import { tool } from "langchain";

// Constants
import { CURRENT_DATE_TIME_DESCRIPTION, DEFAULT_TIME_ZONE, TOOL_NAMES } from "@/constants";

// Utils
import { describeNow } from "@/utils";

// Context
import { readAgentContext } from "@/agent/context";

/** Today's date in the user's zone. A tool, not a prompt block, so the system prompt stays cacheable. */
export const createGetCurrentDateTime = () =>
  tool(async (_input, runtime) => JSON.stringify(describeNow(new Date(), readAgentContext(runtime)?.timeZone ?? DEFAULT_TIME_ZONE)), {
    name: TOOL_NAMES.getCurrentDateTime,
    description: CURRENT_DATE_TIME_DESCRIPTION,
  });
