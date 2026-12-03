// F-03: read requests. "Mine" = requests the user created (D-11 as revised by D-23); one request
// is readable by its requester or its assigned reviewer only (D-10, NFR-03).
import type { PrismaClient } from "@prisma/client";
import { prisma as defaultDb } from "../db";
import { HIGH_VALUE_LIMIT, SECOND_STAGE_LIMIT, requiresSecondApproval } from "./decision-validation";

// D-44 (#72): the limits the client shows, from the one server definition.
const APPROVAL_LIMITS = {
  approveComment: HIGH_VALUE_LIMIT.toFixed(2),
  secondApproval: SECOND_STAGE_LIMIT.toFixed(2),
} as const;
import { filterWhere, type RequestFilters } from "./filters";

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
  secondReviewer: UserRef | null;
  needsSecondApproval: boolean;
  // F-04 v5 (D-44): BR-08 and D-02 limits as 2-decimal strings.
  approvalLimits: { approveComment: string; secondApproval: string };
  history: HistoryEntry[];
}

const USER_REF = { select: { id: true, email: true, name: true } } as const;

// F-08: optional filters, ANDed with the access rule, so they can only narrow the list.
export async function listMyRequests(
  userId: string,
  filters: RequestFilters = {},
  db: PrismaClient = defaultDb,
): Promise<RequestListItem[]> {
  const rows = await db.request.findMany({
    where: { AND: [{ requesterId: userId }, filterWhere(filters)] },
    // D-23 (F-05): drafts first by design (no submittedAt), newest created first,
    // then the rest by submittedAt, newest first.
    orderBy: [{ submittedAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      title: true,
      category: true,
      amount: true,
      status: true,
      submittedAt: true,
      reviewer: USER_REF,
    },
  });
  return rows.map((r) => ({ ...r, amount: r.amount.toFixed(2), submittedAt: r.submittedAt?.toISOString() ?? null }));
}

// Returns null when the request does not exist or the user may not read it.
// The access rule is part of the query, so another user's request is never loaded.
export async function findReadableRequest(
  userId: string,
  requestId: string,
  db: PrismaClient = defaultDb,
): Promise<RequestDetail | null> {
  const r = await db.request.findFirst({
    // F-07 (D-35): the second reviewer reads the request too.
    where: { id: requestId, OR: [{ requesterId: userId }, { reviewerId: userId }, { secondReviewerId: userId }] },
    include: {
      requester: USER_REF,
      reviewer: USER_REF,
      secondReviewer: USER_REF,
      history: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        include: { actor: USER_REF },
      },
    },
  });
  if (!r) return null;
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    amount: r.amount.toFixed(2),
    description: r.description,
    status: r.status,
    submittedAt: r.submittedAt?.toISOString() ?? null,
    requester: r.requester,
    reviewer: r.reviewer,
    secondReviewer: r.secondReviewer,
    needsSecondApproval: requiresSecondApproval(r.amount),
    approvalLimits: APPROVAL_LIMITS,
    history: r.history.map((h) => ({
      id: h.id,
      action: h.action,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      reason: h.reason,
      createdAt: h.createdAt.toISOString(),
      actor: h.actor,
    })),
  };
}
