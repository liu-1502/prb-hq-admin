import type { Route } from "./+types/assistant-activity";

import { AssistantActivityLog } from "~/components/assistant-activity";
import { AssistantUsage } from "~/components/hq-assistant";
import { PermissionGate } from "~/components/permission-gate";
import { PageHeader } from "~/components/states";
import { useMe } from "~/mock/queries";

export const meta: Route.MetaFunction = () => [
  { title: "Assistant activity · PRB HQ Admin" },
];

/**
 * What was typed to the assistant, at HQ and at the outlets, and what came
 * of it (PRD 6.10); an HQ change can be undone here (T-074). Its own page,
 * opened from the Activity button on the Assistant panel: it sat in Audit
 * log, where nobody looks for it, and with Undo it is a working list, not a
 * record of sign-ins and access. Same permission as before (`view_audit`).
 */
export default function AssistantActivity() {
  // The month's spend against the cap (T-088) lives here; the panel shows it
  // only from 80%. Who can change prices and recipes sets the cap.
  const canEdit = useMe().data?.permissions.includes("edit_menu") ?? false;
  return (
    <PermissionGate permission="view_audit">
      <section>
        <PageHeader
          title="Assistant activity"
          actions={<AssistantUsage canEdit={canEdit} variant="page" />}
        />
        <AssistantActivityLog />
      </section>
    </PermissionGate>
  );
}
