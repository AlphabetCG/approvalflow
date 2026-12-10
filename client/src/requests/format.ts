// Display helpers shared by the request pages (F-02, F-03).
import { CATEGORIES } from "./validation";

const amountFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// D-43 (#73): always Bangkok time, so the dates agree with the Bangkok-day filters (D-26).
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" });

// The API sends amounts as exact strings ("1500.00"); at most 100,000.00, so a Number is exact enough to show.
export const formatAmount = (amount: string) => amountFormat.format(Number(amount));

// D-44: a limit from the API ("20000.00") as text: "20,000", or "20,000.50" when it has cents.
const wholeFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
export const formatLimit = (limit: string) =>
  Number.isInteger(Number(limit)) ? wholeFormat.format(Number(limit)) : formatAmount(limit);

export const formatDateTime = (iso: string) => dateFormat.format(new Date(iso));

export const categoryLabel = (value: string) => CATEGORIES.find((c) => c.value === value)?.label ?? value;

const ACTION_LABELS: Record<string, string> = {
  CREATE_DRAFT: "Created as draft", // F-05
  SUBMIT: "Submitted",
  APPROVE: "Approved",
  REJECT: "Rejected",
  RETURN: "Returned", // F-06
  RESUBMIT: "Resubmitted", // F-06
};
export const actionLabel = (action: string) => ACTION_LABELS[action] ?? action;
