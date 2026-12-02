import { formatTimeOrDateTime } from "~/lib/format";
import type { Outlet } from "~/mock/types";

/** PRD 7.10: the hub reports every 10s and counts as gone after 30s. */
export function hubOnline(lastReportAt: string | null) {
  if (lastReportAt === null) return false;
  return Date.now() - Date.parse(lastReportAt) < 30_000;
}

/**
 * An outlet's hub as HQ sees it (PRD NR-03): connected, or "Disconnected
 * since hh:mm" (the time of its last report), or no hub yet.
 */
export function hubStatus(
  outlet: Pick<Outlet, "hubEnrolledAt" | "hubLastReportAt">,
): { tone: "success" | "error" | "muted"; label: string } {
  if (outlet.hubEnrolledAt === null) return { tone: "muted", label: "Not enrolled" };
  if (hubOnline(outlet.hubLastReportAt)) return { tone: "success", label: "Connected" };
  return {
    tone: "error",
    label:
      outlet.hubLastReportAt === null
        ? "Disconnected"
        : `Disconnected since ${formatTimeOrDateTime(outlet.hubLastReportAt)}`,
  };
}
