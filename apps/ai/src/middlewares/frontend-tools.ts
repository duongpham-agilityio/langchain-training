import { createMiddleware } from "langchain";
import { AIMessage, ToolMessage } from "@langchain/core/messages";
import type { DynamicStructuredTool } from "@langchain/core/tools";

// Constants
import { FRONTEND_TOOL_MIXED_CALL_MESSAGE, FRONTEND_TOOLS_CONFIG_KEY } from "@/constants";

/** The frontend tools of this run, as `chainFn` put them into `configurable`; empty when the browser sent none. */
const readFrontendTools = (configurable: Record<string, unknown> | undefined): DynamicStructuredTool[] => {
  const value = configurable?.[FRONTEND_TOOLS_CONFIG_KEY] as { tools?: DynamicStructuredTool[] } | undefined;
  return value?.tools ?? [];
};

/**
 * Lets the model call the tools the browser registered (CopilotKit `useFrontendTool`) without the graph ever
 * running them. The stock `@ag-ui/langchain` bridge hands them to `chainFn` as `DynamicStructuredTool`s but does
 * not bind them to our `createAgent`, whose tools are static server tools. So:
 * - `wrapModelCall` appends them to the model request (a name that is also a server tool is skipped);
 * - `afterModel` ends the graph when the last AI message calls only frontend tools: the tool call streams to the
 *   client, which runs it and sends the result as a `ToolMessage` in the next run. The graph's `ToolNode` does
 *   not know these tools and must never run them;
 * - `wrapToolCall` exists because `createAgent` refuses tools added in `wrapModelCall` without one. It is reached
 *   only when a message mixes a frontend call with a server call (no jump, `ToolNode` runs the server ones):
 *   the frontend call is answered with an error so the model repeats it alone. The prompt asks for one tool call
 *   at a time; this is the safety net.
 */
export const createFrontendToolsMiddleware = () =>
  createMiddleware({
    name: "FrontendToolsMiddleware",
    wrapModelCall: (request, handler) => {
      const frontendTools = readFrontendTools(request.runtime.configurable);
      if (frontendTools.length === 0) return handler(request);
      const serverNames = new Set(request.tools.map((tool) => tool.name));
      return handler({
        ...request,
        tools: [...request.tools, ...frontendTools.filter((tool) => !serverNames.has(tool.name))],
      });
    },
    afterModel: {
      canJumpTo: ["end"],
      hook: (state, runtime) => {
        const last = state.messages.at(-1);
        if (!AIMessage.isInstance(last) || !last.tool_calls?.length) return;
        const frontendNames = new Set(readFrontendTools(runtime.configurable).map((tool) => tool.name));
        if (!last.tool_calls.every((call) => frontendNames.has(call.name))) return;
        return { jumpTo: "end" as const };
      },
    },
    wrapToolCall: (request, handler) => {
      const frontendNames = new Set(readFrontendTools(request.runtime.configurable).map((tool) => tool.name));
      if (!frontendNames.has(request.toolCall.name)) return handler(request);
      return new ToolMessage({
        tool_call_id: request.toolCall.id ?? "",
        name: request.toolCall.name,
        status: "error",
        content: FRONTEND_TOOL_MIXED_CALL_MESSAGE,
      });
    },
  });
