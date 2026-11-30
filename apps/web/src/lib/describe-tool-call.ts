import {
  LOAD_SKILL_MESSAGE,
  LOAD_SKILL_TOOL_NAME,
  SKILL_MESSAGES,
  TOOL_MESSAGES,
} from '@/constants/processing-messages.ts';

// `load_skill` takes `{ names: [...] }`. The arguments stream in as partial
// JSON (they arrive after the tool call starts), so a parse error just means
// "not complete yet" and gives the generic text; it is called again per chunk.
const describeLoadSkill = (args: string): string => {
  try {
    const { names } = JSON.parse(args) as { names?: unknown };
    if (Array.isArray(names) && names.length === 1) {
      return SKILL_MESSAGES[String(names[0])] ?? LOAD_SKILL_MESSAGE;
    }
    // The model often loads several at once; the list keeps growing while it streams.
    if (Array.isArray(names) && names.length > 1) {
      return `Loading ${names.length} sets of release rules`;
    }
  } catch {
    // partial arguments
  }
  return LOAD_SKILL_MESSAGE;
};

// The status text for a tool call that started: what that tool does. A tool
// with no entry in TOOL_MESSAGES gets a generic "Calling <name>".
export const describeToolCall = (name: string, args: string): string => {
  if (name === LOAD_SKILL_TOOL_NAME) return describeLoadSkill(args);
  return TOOL_MESSAGES[name] ?? `Calling ${name}`;
};
