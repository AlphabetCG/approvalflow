// F-02: store a validated request with its reviewer and first history row.
// F-05: drafts (D-18..D-22): create, edit and submit a request saved as DRAFT.
// F-06: edit and resubmit a RETURNED request (D-30..D-32).
import type { Prisma, PrismaClient, RequestStatus } from "@prisma/client";
import type { AuthUser } from "../auth/session";
import { prisma as defaultDb } from "../db";
import { conflict, notFound } from "../http";
import { pickReviewer } from "./assign-reviewer";
import type { SubmitRequestInput } from "./validation";

const USER_REF = { select: { id: true, email: true } } as const;
const INCLUDE = { requester: USER_REF, reviewer: USER_REF } as const;

export interface SubmittedRequest {
  id: string;
  title: string;
  category: string;
  amount: string;
  description: string;
  status: string;
  // F-05: null for a draft (D-19).
  submittedAt: string | null;
  requester: { id: string; email: string };
  reviewer: { id: string; email: string } | null;
}

type Requester = Pick<AuthUser, "id" | "department">;
type StoredRequest = Prisma.RequestGetPayload<{ include: typeof INCLUDE }>;

// D-01: round-robin among the department's reviewers, never the requester. A draft has
// no reviewer, so it never counts as "last assigned" (F-05 D-19). Shared by F-02 and F-05.
async function assignReviewer(tx: Prisma.TransactionClient, requester: Requester): Promise<string> {
  const reviewers = await tx.user.findMany({
    where: { role: "REVIEWER", department: requester.department },
    select: { id: true },
    orderBy: { id: "asc" },
  });
  const last = await tx.request.findFirst({
    where: { reviewer: { department: requester.department } },
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
    select: { reviewerId: true },
  });
  const reviewerId = pickReviewer(
    reviewers.map((r) => r.id),
    requester.id,
    last?.reviewerId ?? null,
  );
  if (!reviewerId) throw conflict("No reviewer is available in your department");
  return reviewerId;
}

const toResponse = (r: StoredRequest): SubmittedRequest => ({
  id: r.id,
  title: r.title,
  category: r.category,
  amount: r.amount.toFixed(2),
  description: r.description,
  status: r.status,
  submittedAt: r.submittedAt?.toISOString() ?? null,
  requester: r.requester,
  reviewer: r.reviewer,
});

// One transaction: if the history row cannot be written, no request is stored.
export async function submitRequest(
  requester: Requester,
  input: SubmitRequestInput,
  db: PrismaClient = defaultDb,
): Promise<SubmittedRequest> {
  const created = await db.$transaction(async (tx) => {
    const reviewerId = await assignReviewer(tx, requester);
    return tx.request.create({
      data: {
        ...input,
        requesterId: requester.id,
        reviewerId,
        status: "SUBMITTED",
        // F-05 v2: the column has no default any more, so a submit sets the time itself.
        submittedAt: new Date(),
        history: {
          create: { actorId: requester.id, action: "SUBMIT", fromStatus: null, toStatus: "SUBMITTED" },
        },
      },
      include: INCLUDE,
    });
  });
  return toResponse(created);
}

// BR-05: the statuses in which the requester may edit (T-05-01): DRAFT (F-05) and RETURNED (F-06, D-32).
const EDITABLE: readonly RequestStatus[] = ["DRAFT", "RETURNED"];
export const canEdit = (status: RequestStatus): boolean => EDITABLE.includes(status);
export const ONLY_DRAFT_MESSAGE = "Only a draft or a returned request can be edited";

// F-05 (D-19, D-22): no reviewer, no submittedAt, one CREATE_DRAFT row, in one statement.
export async function createDraft(
  requester: Requester,
  input: SubmitRequestInput,
  db: PrismaClient = defaultDb,
): Promise<SubmittedRequest> {
  const created = await db.request.create({
    data: {
      ...input,
      requesterId: requester.id,
      status: "DRAFT",
      history: { create: { actorId: requester.id, action: "CREATE_DRAFT", fromStatus: null, toStatus: "DRAFT" } },
    },
    include: INCLUDE,
  });
  return toResponse(created);
}

// D-21: scoped to the requester in the query, so another user's request is never loaded.
async function findOwn(tx: Prisma.TransactionClient, requesterId: string, requestId: string) {
  const r = await tx.request.findFirst({ where: { id: requestId, requesterId }, select: { status: true } });
  if (!r) throw notFound("Request not found");
  return r;
}

// PATCH checks 3–5 of the contract (the route does 1–2). Editing writes no history row (D-22).
export async function updateDraft(
  requester: Requester,
  requestId: string,
  input: SubmitRequestInput,
  db: PrismaClient = defaultDb,
): Promise<SubmittedRequest> {
  return db.$transaction(async (tx) => {
    const r = await findOwn(tx, requester.id, requestId);
    if (!canEdit(r.status)) throw conflict(ONLY_DRAFT_MESSAGE);
    // Conditional on the status read above, so a submit that won the race is not overwritten (BR-07).
    const updated = await tx.request.updateMany({
      where: { id: requestId, requesterId: requester.id, status: r.status },
      data: input,
    });
    if (updated.count === 0) throw conflict(ONLY_DRAFT_MESSAGE);
    return toResponse(await tx.request.findUniqueOrThrow({ where: { id: requestId }, include: INCLUDE }));
  });
}

// Submit checks 2–5 of the contract. The stored fields are not validated again (D-18).
// F-06 (D-30, D-31): from RETURNED it keeps the reviewer and the first submittedAt and writes RESUBMIT.
export async function submitDraft(
  requester: Requester,
  requestId: string,
  db: PrismaClient = defaultDb,
): Promise<SubmittedRequest> {
  return db.$transaction(async (tx) => {
    const r = await findOwn(tx, requester.id, requestId);
    if (r.status !== "DRAFT" && r.status !== "RETURNED") throw conflict(`This request is already ${r.status}`);
    const resubmit = r.status === "RETURNED";
    // WHERE status = <read status>: of two simultaneous submits only one updates the row (BR-07).
    const updated = await tx.request.updateMany({
      where: { id: requestId, requesterId: requester.id, status: r.status },
      data: resubmit
        ? { status: "SUBMITTED" }
        : { status: "SUBMITTED", reviewerId: await assignReviewer(tx, requester), submittedAt: new Date() },
    });
    if (updated.count === 0) {
      const now = await tx.request.findUniqueOrThrow({ where: { id: requestId }, select: { status: true } });
      throw conflict(`This request is already ${now.status}`);
    }
    await tx.requestHistory.create({
      data: {
        requestId,
        actorId: requester.id,
        action: resubmit ? "RESUBMIT" : "SUBMIT",
        fromStatus: r.status,
        toStatus: "SUBMITTED",
      },
    });
    return toResponse(await tx.request.findUniqueOrThrow({ where: { id: requestId }, include: INCLUDE }));
  });
}
