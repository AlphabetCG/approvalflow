// F-04 state machine (BR-02). F-06 adds RETURN (SUBMITTED → RETURNED, D-29).
// F-07 (D-34): SECOND_REVIEW ends in APPROVED or REJECTED, with no return (D-37). A stage-1
// approve above D-02 goes to SECOND_REVIEW instead of APPROVED; decide() makes that
// choice, because it depends on the stored amount.
import type { HistoryAction, RequestStatus } from "@prisma/client";

export type DecisionAction = Extract<HistoryAction, "APPROVE" | "REJECT" | "RETURN">;

const TRANSITIONS: Partial<Record<RequestStatus, Partial<Record<DecisionAction, RequestStatus>>>> = {
  SUBMITTED: { APPROVE: "APPROVED", REJECT: "REJECTED", RETURN: "RETURNED" },
  SECOND_REVIEW: { APPROVE: "APPROVED", REJECT: "REJECTED" },
};

// The status after `action`, or null when the transition is not allowed.
export function nextStatus(from: RequestStatus, action: DecisionAction): RequestStatus | null {
  return TRANSITIONS[from]?.[action] ?? null;
}
