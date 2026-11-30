import { ToolCallStatus, useHumanInTheLoop } from '@copilotkit/react-core/v2';
import {
  PUBLISH_RELEASE_NOTES_TO_SLACK_DESCRIPTION,
  RELEASE_COPILOT_AGENT_ID,
  SCHEDULE_APPROVAL_MESSAGES,
  SCHEDULE_RELEASE_SEND_DESCRIPTION,
  ScheduleSendToolInputSchema,
  SLACK_APPROVAL_MESSAGES,
  SlackPublishToolInputSchema,
  TOOL_NAMES,
} from '@training/contracts';
import SchedulePublishConfirmCard from '@/components/chat/SchedulePublishConfirmCard.tsx';
import SlackPublishConfirmCard from '@/components/chat/SlackPublishConfirmCard.tsx';

// What the model reads back: a short JSON string. `approved: true` is what the server's approval gate looks for.
const toApproval = (message: string): string =>
  JSON.stringify({ ok: true, approved: true, message });

const toRejection = (message: string): string =>
  JSON.stringify({ ok: false, approved: false, error: message });

// Slack publish and schedule send are human-in-the-loop frontend tools that only ASK: the card answers "approved" or
// "rejected" at once (no request to wait for, so the run does not stall), and the model then calls the server tool
// that does the send (`executeSlackPublish`, `executeScheduleSend`), which the server lets through only after an
// approval. Nothing draws after the answer: the model's reply says what happened. The email send is hidden for now.
// SINGLE CALL SITE, see DashboardPage.tsx: a second registration would render two cards.
export const useReleaseApprovals = (): void => {
  useHumanInTheLoop({
    name: TOOL_NAMES.publishReleaseNotesToSlack,
    description: PUBLISH_RELEASE_NOTES_TO_SLACK_DESCRIPTION,
    parameters: SlackPublishToolInputSchema,
    agentId: RELEASE_COPILOT_AGENT_ID,
    render: (props) => {
      if (props.status !== ToolCallStatus.Executing) return <></>;
      const { args, respond } = props;
      return (
        <SlackPublishConfirmCard
          label={args.release?.openingLine}
          content={args.release?.openingLine}
          onApprove={() => respond(toApproval(SLACK_APPROVAL_MESSAGES.APPROVED))}
          onReject={() => respond(toRejection(SLACK_APPROVAL_MESSAGES.REJECTED))}
        />
      );
    },
  });

  useHumanInTheLoop({
    name: TOOL_NAMES.scheduleReleaseSend,
    description: SCHEDULE_RELEASE_SEND_DESCRIPTION,
    parameters: ScheduleSendToolInputSchema,
    agentId: RELEASE_COPILOT_AGENT_ID,
    render: (props) => {
      if (props.status !== ToolCallStatus.Executing) return <></>;
      const { args, respond } = props;
      return (
        <SchedulePublishConfirmCard
          label={args.release?.openingLine}
          localDateTime={args.localDateTime}
          onApprove={() => respond(toApproval(SCHEDULE_APPROVAL_MESSAGES.APPROVED))}
          onReject={() =>
            respond(toRejection(SCHEDULE_APPROVAL_MESSAGES.REJECTED))
          }
        />
      );
    },
  });
};
