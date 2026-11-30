/**
 * The stock bridge streams a tool call id as `<id>-idx-<n>` whenever the model chunk has an index (OpenAI always does),
 * but the checkpoint keeps the model's own `<id>`. The client's ToolMessage carries the suffixed id, so it is
 * stripped before the message meets the checkpointed AI message.
 */
export const BRIDGE_TOOL_CALL_ID_SUFFIX = /-idx-\d+$/;
