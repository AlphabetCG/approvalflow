// F-04 state machine (BR-02). F-06 adds RETURN (SUBMITTED → RETURNED, D-29).
import type { HistoryAction, RequestStatus } from "@prisma/client";

export type DecisionAction = Extract<HistoryAction, "APPROVE" | "REJECT" | "RETURN">;

const TRANSITIONS: Partial<Record<RequestStatus, Partial<Record<DecisionAction, RequestStatus>>>> = {
  SUBMITTED: { APPROVE: "APPROVED", REJECT: "REJECTED", RETURN: "RETURNED" },
};

// The status after `action`, or null when the transition is not allowed.
export function nextStatus(from: RequestStatus, action: DecisionAction): RequestStatus | null {
  return TRANSITIONS[from]?.[action] ?? null;
}
