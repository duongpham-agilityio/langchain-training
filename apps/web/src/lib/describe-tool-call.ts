import {
  LOAD_SKILL_MESSAGE,
  LOAD_SKILL_TOOL_NAME,
  SKILL_MESSAGES,
  TOOL_MESSAGES,
  WRITING_MESSAGE,
} from '@/constants/processing-messages.ts';

interface ToolCallLike {
  function: { name: string; arguments: string };
}

// `load_skill` takes `{ names: [...] }`. The arguments stream in as partial
// JSON, so a parse error just means "not complete yet" and gives the generic text.
const describeLoadSkill = (call: ToolCallLike): string => {
  try {
    const { names } = JSON.parse(call.function.arguments) as {
      names?: unknown;
    };
    if (Array.isArray(names) && names.length === 1) {
      return SKILL_MESSAGES[String(names[0])] ?? LOAD_SKILL_MESSAGE;
    }
  } catch {
    // partial arguments
  }
  return LOAD_SKILL_MESSAGE;
};

// The status text for a tool call that is running: what that tool does.
export const describeToolCall = (call: ToolCallLike): string => {
  if (call.function.name === LOAD_SKILL_TOOL_NAME) {
    return describeLoadSkill(call);
  }
  return TOOL_MESSAGES[call.function.name] ?? WRITING_MESSAGE;
};
