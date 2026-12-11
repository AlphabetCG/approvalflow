// Response shapes of the request API (contracts F-02 and F-03).

// F-08: the statuses the API can return, for the Status filter: DRAFT (F-05),
// RETURNED (F-06) and SECOND_REVIEW (F-07) included (server: the RequestStatus enum).
export const REQUEST_STATUSES = ["SUBMITTED", "APPROVED", "REJECTED", "DRAFT", "RETURNED", "SECOND_REVIEW"] as const;

export interface UserRef {
  id: string;
  email: string;
  name: string;
}

export interface RequestListItem {
  id: string;
  title: string;
  category: string;
  amount: string;
  status: string;
  // F-05: null for a draft (D-19).
  submittedAt: string | null;
  reviewer: UserRef | null;
}

export interface HistoryEntry {
  id: string;
  action: string;
  fromStatus: string | null;
  toStatus: string;
  reason: string | null;
  createdAt: string;
  actor: UserRef;
}

export interface RequestDetail {
  id: string;
  title: string;
  category: string;
  amount: string;
  description: string;
  status: string;
  // F-05: null for a draft (D-19).
  submittedAt: string | null;
  requester: UserRef;
  reviewer: UserRef | null;
  // F-07: the stage-2 reviewer once set, and whether the amount needs two approvals (D-02).
  secondReviewer?: UserRef | null;
  needsSecondApproval?: boolean;
  // F-04 v5 (D-44): limits from the server, as "20000.00".
  approvalLimits: { approveComment: string; secondApproval: string };
  history: HistoryEntry[];
}

// F-04: one row of GET /api/reviews/queue.
export interface QueueItem {
  id: string;
  title: string;
  category: string;
  amount: string;
  submittedAt: string;
  requester: UserRef;
  // F-07: 1 = first approval, 2 = second approval.
  stage?: 1 | 2;
}

// F-04: response of POST /api/requests/:id/approve and /reject.
export interface Decision {
  id: string;
  status: string;
  // F-07: set when the request needs (or got) a second reviewer.
  secondReviewer?: UserRef | null;
  decision: HistoryEntry;
}
