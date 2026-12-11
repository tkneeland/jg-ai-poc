// Payment status on completed jobs (A32). Mirrors what Marcy tracks in QuickBooks/Excel today; simulated in the POC.
import type { WorkOrder } from "./types";

export const PAYMENT_TERMS_DAYS = 30;
const DAY = 24 * 3600_000;

/** Whole days since the invoice went out, while it is unpaid; 0 when paid or not invoiced. */
export function unpaidDays(wo: WorkOrder, now = Date.now()) {
  if (!wo.invoice || wo.invoice.paidAt) return 0;
  return Math.floor((now - Date.parse(wo.invoice.sentAt)) / DAY);
}

/** Unpaid past the payment terms: someone should chase it. */
export function isOverdue(wo: WorkOrder, now = Date.now()) {
  return wo.lane === "completed" && unpaidDays(wo, now) > PAYMENT_TERMS_DAYS;
}
