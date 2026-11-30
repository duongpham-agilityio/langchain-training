export {
  PROJECT_ID_HEADER,
  PROJECT_NAME_MAX_LENGTH,
  PROJECT_REQUIRED_MESSAGE,
  PROJECTS_PATH,
} from "@training/contracts";

/** REST answer (404) for a project that is not the caller's or does not exist: same wording for both, so ids of others leak nothing. */
export const PROJECT_NOT_FOUND_MESSAGE = "Project not found";