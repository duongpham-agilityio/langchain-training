import { createMiddleware } from "langchain";
import { AIMessage, HumanMessage, type BaseMessage } from "@langchain/core/messages";

// Constants
import { GUARD_REPLIES } from "@/constants";

// Utils
import type { PromptInjectionGuard } from "@/utils";

/**
 * Thrown by the guard middleware when a turn is blocked; `reply` is the refusal the user should see and
 * `messageId` the id of the blocked user message, so the caller can remove it from the checkpointer.
 */
export class PromptInjectionBlocked extends Error {
  constructor(
    readonly reply: string,
    readonly messageId?: string,
  ) {
    super(reply);
    this.name = "PromptInjectionBlocked";
  }
}

/**
 * The prompt-injection guard on the latest user message. Returns the refusal reply, or null when the turn may
 * run. Runs before the first model call so a blocked turn is never answered (see createPromptInjectionGuard).
 */
export const guardLatestMessage = async (
  guard: PromptInjectionGuard | undefined,
  incoming: BaseMessage[],
): Promise<string | null> => {
  const latest = incoming.at(-1);
  if (!guard || !latest || !HumanMessage.isInstance(latest)) return null;
  // Context for short follow-ups; guard replies are not real assistant turns.
  const previousAssistant = incoming
    .slice(0, -1)
    .findLast((m) => AIMessage.isInstance(m) && m.text !== "" && !GUARD_REPLIES.includes(m.text));
  return guard(latest.text, previousAssistant?.text);
};

/**
 * The prompt-injection guard as agent middleware: the latest user message plus the previous real assistant message
 * as context, checked before the first model call. A block is an exception, not `jumpTo: "end"`, so the caller can
 * answer with the refusal and skip every later step (thread row, title, evaluation).
 */
export const createPromptInjectionMiddleware = (guard: PromptInjectionGuard) =>
  createMiddleware({
    name: "PromptInjectionMiddleware",
    beforeAgent: async (state) => {
      const reply = await guardLatestMessage(guard, state.messages);
      if (reply !== null) throw new PromptInjectionBlocked(reply, state.messages.at(-1)?.id);
      return undefined;
    },
  });
