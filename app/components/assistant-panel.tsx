import {
  AssistantUsage,
  CAP_WARN_AT,
  HqAssistantChat,
  useAssistantSpend,
} from "~/components/hq-assistant";
import { EmptyState, LoadingRows } from "~/components/states";
import {
  useAllStockItems,
  useDishes,
  useMe,
  useSynonyms,
} from "~/mock/queries";

/**
 * The Assistant panel's body: the chat, and nothing else. The log of what
 * was typed, at HQ and at the outlets, is a page of its own (/assistant/activity).
 * Price and recipe commands are HQ-only (PRD NR-80).
 */
export function AssistantPanelBody() {
  const me = useMe();
  const dishesQuery = useDishes();
  const itemsQuery = useAllStockItems();
  const synonymsQuery = useSynonyms({ search: "", targetType: "", page: 1 });
  const { used } = useAssistantSpend();
  if (me.isPending)
    return (
      <div className="p-4">
        <LoadingRows label="Checking your access…" rows={3} />
      </div>
    );
  if (me.data === undefined || !me.data.permissions.includes("edit_menu"))
    return (
      <div className="p-4">
        <EmptyState
          title="The assistant changes prices and recipes"
          description="Only an HQ admin can use it. Ask one if you need a change."
        />
      </div>
    );
  return (
    <HqAssistantChat
      dishes={dishesQuery.data ?? []}
      items={itemsQuery.data ?? []}
      synonyms={synonymsQuery.data?.rows ?? []}
      user={{ id: me.data.id, fullName: me.data.fullName }}
      framed={false}
      // Spend against the monthly cap (T-088), only from 80% of it: below
      // that there is nothing to act on. A band right over the message box,
      // where you are about to spend; at the cap the box locks. Seeing and
      // setting the cap otherwise is on the Assistant activity page.
      aboveInput={used >= CAP_WARN_AT ? <AssistantUsage canEdit variant="panel" /> : null}
      capReached={used >= 1}
    />
  );
}
