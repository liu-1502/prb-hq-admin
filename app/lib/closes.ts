import type { RegisterClose } from "~/mock/types";

/** A finished close with a difference that HQ has not reviewed yet (PRD 7.8). */
export function needsReview(close: RegisterClose) {
  return !close.open && close.review === "pending_review";
}
