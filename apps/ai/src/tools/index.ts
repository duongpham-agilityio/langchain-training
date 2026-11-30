import type { BaseStore } from "@langchain/langgraph";
import type { Pool } from "pg";

import { DEFAULT_PUBLIC_URL } from "@/constants";

import { createGetChangelog } from "./get-changelog";
import { createGetCurrentDateTime } from "./get-current-date-time";
import { createExecuteScheduleSend, createExecuteSlackPublish } from "./execute-release-send";
import { createPublishChangelogPage } from "./publish-changelog-page";
import { createUserMemoryTools } from "./user-memory";

export * from "./execute-release-send";
export * from "./get-changelog";
export * from "./get-current-date-time";
export * from "./publish-changelog-page";
export * from "./user-memory";

// The approval cards (Slack, schedule) are frontend human-in-the-loop tools; these server tools do the send after the
// user approved (see `createApprovalGateMiddleware`). The email send is hidden for now.
export const createTools = (pool: Pool, store?: BaseStore, publicBaseUrl = DEFAULT_PUBLIC_URL) => [
  createGetCurrentDateTime(),
  createGetChangelog(pool),
  createPublishChangelogPage(pool, publicBaseUrl),
  createExecuteSlackPublish(pool),
  createExecuteScheduleSend(pool),
  ...(store ? createUserMemoryTools(store) : []),
];
