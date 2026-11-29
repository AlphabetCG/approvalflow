// F-04: approve or reject a request, and the reviewer's queue.
import type { Prisma, PrismaClient, RequestStatus } from "@prisma/client";
import { prisma as defaultDb } from "../db";
import { badRequest, conflict, forbidden, notFound } from "../http";
import { filterWhere, type RequestFilters } from "./filters";
import { pickReviewer } from "./assign-reviewer";
import {
  HIGH_VALUE_MESSAGE,
  MIN_REJECT_REASON,
  requiresApproveComment,
  requiresSecondApproval,
} from "./decision-validation";
import { nextStatus, type DecisionAction } from "./transitions";

const USER_REF = { select: { id: true, email: true, name: true } } as const;

export interface UserRef {
  id: string;
  email: string;
  name: string;
}

export interface QueueItem {
  id: string;
  title: string;
  category: string;
  amount: string;
  submittedAt: string;
  requester: UserRef;
  // F-07: 1 = first approval (SUBMITTED), 2 = second approval (SECOND_REVIEW).
  stage: 1 | 2;
}

// Same shape as a HistoryEntry in F-03, so the client can append it.
export interface DecisionEntry {
  id: string;
  action: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  reason: string | null;
  createdAt: string;
  actor: UserRef;
}

export interface Decision {
  id: string;
  status: RequestStatus;
  // F-07: the second reviewer once set (by this decision or an earlier stage-1 approval).
  secondReviewer: UserRef | null;
  decision: DecisionEntry;
}

// D-15: assigned SUBMITTED requests, oldest first. F-08: optional filters, ANDed.
// F-07 (D-37): also the SECOND_REVIEW requests whose second reviewer I am.
export async function listQueue(
  reviewerId: string,
  filters: RequestFilters = {},
  db: PrismaClient = defaultDb,
): Promise<QueueItem[]> {
  const rows = await db.request.findMany({
    where: {
      AND: [
        { OR: [{ reviewerId, status: "SUBMITTED" }, { secondReviewerId: reviewerId, status: "SECOND_REVIEW" }] },
        filterWhere(filters),
      ],
    },
    orderBy: [{ submittedAt: "asc" }, { id: "asc" }],
    select: { id: true, title: true, category: true, amount: true, status: true, submittedAt: true, requester: USER_REF },
  });
  // Only submitted rows are listed, and they always have submittedAt (F-05 CHECK).
  return rows.map(({ status, ...r }) => ({
    ...r,
    amount: r.amount.toFixed(2),
    submittedAt: r.submittedAt!.toISOString(),
    stage: status === "SECOND_REVIEW" ? 2 : 1,
  }));
}

// F-07 (D-35): round-robin among the requester's department reviewers, never the
// requester or the stage-1 reviewer, after the department's last second-stage
// reviewer (the request of the newest SUBMITTED -> SECOND_REVIEW history row).
async function pickSecondReviewer(
  tx: Prisma.TransactionClient,
  r: { requesterId: string; reviewerId: string | null; requester: { department: string } },
): Promise<string> {
  const department = r.requester.department;
  const reviewers = await tx.user.findMany({
    where: { role: "REVIEWER", department, ...(r.reviewerId && { id: { not: r.reviewerId } }) },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  const last = await tx.requestHistory.findFirst({
    where: { action: "APPROVE", toStatus: "SECOND_REVIEW", request: { requester: { department } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { request: { select: { secondReviewerId: true } } },
  });
  const id = pickReviewer(
    reviewers.map((u) => u.id),
    r.requesterId,
    last?.request.secondReviewerId ?? null,
  );
  // D-36: nothing is stored; the stage-1 reviewer can still reject.
  if (!id) throw conflict("No second reviewer is available in this department");
  return id;
}

// Checks 4–10 of the contract (F-04 v4, F-07 v1.1), in order. The status update is conditional
// (WHERE status = current), so of two simultaneous decisions only one
// updates the row (BR-07); the history row is in the same transaction.
export async function decide(
  reviewerId: string,
  requestId: string,
  action: DecisionAction,
  reason: string | null,
  db: PrismaClient = defaultDb,
): Promise<Decision> {
  return db.$transaction(async (tx) => {
    // D-13 / D-10: a request the caller is not part of looks like an unknown id.
    // The scope is part of the query, so another reviewer's request is never
    // loaded (T-04-09, T-04-23). F-07: the second reviewer is part of it.
    const r = await tx.request.findFirst({
      where: { id: requestId, OR: [{ requesterId: reviewerId }, { reviewerId }, { secondReviewerId: reviewerId }] },
      select: {
        status: true,
        requesterId: true,
        reviewerId: true,
        secondReviewerId: true,
        amount: true,
        requester: { select: { department: true } },
      },
    });
    if (!r) throw notFound("Request not found");
    if (r.requesterId === reviewerId) throw forbidden("You cannot decide on your own request");

    let to = nextStatus(r.status, action);
    if (!to) throw conflict(`This request is already ${r.status}`);

    // Check 7, F-07 (D-37): who acts depends on the stage.
    const secondStage = r.status === "SECOND_REVIEW";
    if ((secondStage ? r.secondReviewerId : r.reviewerId) !== reviewerId) {
      if (secondStage) throw forbidden("The second approval must come from another reviewer");
      throw notFound("Request not found");
    }

    // Check 8, CR-01 (BR-08, D-17): only after 404 / 403 / 409, so an outsider
    // cannot learn the amount from a 400. `reason` is already trimmed. Both stages (D-38).
    if (action === "APPROVE" && requiresApproveComment(r.amount) && (reason ?? "").length < MIN_REJECT_REASON) {
      throw badRequest(HIGH_VALUE_MESSAGE, [{ field: "reason", message: HIGH_VALUE_MESSAGE }]);
    }

    // Check 9, F-07 (D-02, D-35, D-36): a stage-1 approval above 50,000 goes to a second reviewer.
    let secondReviewerId = r.secondReviewerId;
    if (!secondStage && action === "APPROVE" && requiresSecondApproval(r.amount)) {
      secondReviewerId = await pickSecondReviewer(tx, r);
      to = "SECOND_REVIEW";
    }

    // Check 10 (BR-07): conditional on the status and the acting reviewer read above,
    // so of two simultaneous decisions only one updates the row.
    const updated = await tx.request.updateMany({
      where: { id: requestId, status: r.status, ...(secondStage ? { secondReviewerId: reviewerId } : { reviewerId }) },
      data: { status: to, secondReviewerId },
    });
    if (updated.count === 0) throw conflict("This request was decided by someone else");

    const second = secondReviewerId
      ? await tx.user.findUniqueOrThrow({ where: { id: secondReviewerId }, ...USER_REF })
      : null;

    const h = await tx.requestHistory.create({
      data: { requestId, actorId: reviewerId, action, fromStatus: r.status, toStatus: to, reason },
      include: { actor: USER_REF },
    });
    return {
      id: requestId,
      status: to,
      secondReviewer: second,
      decision: {
        id: h.id,
        action: h.action,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        reason: h.reason,
        createdAt: h.createdAt.toISOString(),
        actor: h.actor,
      },
    };
  });
}
