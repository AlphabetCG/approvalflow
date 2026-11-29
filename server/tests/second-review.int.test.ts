// F-07: multi-stage approval (contract docs/sprints/sprint-2/F-07.md v1.1, D-02, D-34..D-38).
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { loadConfig } from "../src/config";
import { checkDatabase } from "../src/db";
import { createUser, loginAs, type TestUser } from "./helpers/auth";
import { prisma, resetDb } from "./helpers/db";

const app = createApp({
  config: loadConfig({ CLIENT_DIST: "does-not-exist", NODE_ENV: "test" }),
  checkDb: checkDatabase,
});

async function signedIn(user: TestUser) {
  const agent = request.agent(app);
  await loginAs(agent, user);
  return agent;
}

// A SUBMITTED request assigned to `stage1`, or (with `second`) a request already
// approved at stage 1 and waiting in SECOND_REVIEW, with the history rows F-04 writes.
async function makeRequest(
  requester: TestUser,
  stage1: TestUser,
  {
    amount = "60000.00",
    submittedAt = new Date("2026-11-20T03:00:00.000Z"),
    second,
    category = "TRAVEL" as const,
  }: { amount?: string; submittedAt?: Date; second?: TestUser; category?: "TRAVEL" | "SUPPLIES" } = {},
) {
  const history: object[] = [{ actorId: requester.id, action: "SUBMIT", toStatus: "SUBMITTED", createdAt: submittedAt }];
  if (second) {
    history.push({
      actorId: stage1.id,
      action: "APPROVE",
      fromStatus: "SUBMITTED",
      toStatus: "SECOND_REVIEW",
      reason: "Stage one agreed",
      createdAt: new Date(submittedAt.getTime() + 60_000),
    });
  }
  return prisma.request.create({
    data: {
      requesterId: requester.id,
      reviewerId: stage1.id,
      secondReviewerId: second?.id ?? null,
      title: `Request of ${amount}`,
      category,
      amount,
      description: "Multi-stage test request",
      status: second ? "SECOND_REVIEW" : "SUBMITTED",
      submittedAt,
      history: { create: history as never },
    },
  });
}

const state = async (id: string) => {
  const r = await prisma.request.findUniqueOrThrow({ where: { id }, include: { history: true } });
  return { status: r.status, decisions: r.history.filter((h) => h.action !== "SUBMIT").length };
};

const ref = (u: TestUser) => ({ id: u.id, email: u.email, name: u.name });
const COMMENT = { reason: "Budget line 4.2 agreed" };
const HIGH_VALUE = "Approving a request over 20,000 THB needs a comment of at least 10 characters";
const NOT_FOUND = { error: "NOT_FOUND", message: "Request not found" };

let requester: TestUser;
let r1: TestUser;
let r2: TestUser;

beforeEach(async () => {
  await resetDb();
  requester = await createUser({ role: "REQUESTER", department: "ENGINEERING", name: "Anan" });
  r1 = await createUser({ role: "REVIEWER", department: "ENGINEERING", name: "Chai" });
  r2 = await createUser({ role: "REVIEWER", department: "ENGINEERING", name: "Duangjai" });
});
afterAll(() => prisma.$disconnect());

describe("stage 1 (F-07)", () => {
  // T-07-03 (AC-07-1) — guard: at exactly 50,000.00 one approval is final.
  it("approves a 50,000.00 THB request in one step", async () => {
    const r = await makeRequest(requester, r1, { amount: "50000.00" });

    const res = await (await signedIn(r1)).post(`/api/requests/${r.id}/approve`).send(COMMENT);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("APPROVED");
    expect(res.body.secondReviewer ?? null).toBeNull();
    expect(await state(r.id)).toEqual({ status: "APPROVED", decisions: 1 });
  });

  // T-07-04 (AC-07-2)
  it("sends a 50,000.01 THB request to a second reviewer after the first approval", async () => {
    const r = await makeRequest(requester, r1, { amount: "50000.01" });

    const res = await (await signedIn(r1)).post(`/api/requests/${r.id}/approve`).send(COMMENT);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id: r.id,
      status: "SECOND_REVIEW",
      secondReviewer: ref(r2),
      decision: { action: "APPROVE", fromStatus: "SUBMITTED", toStatus: "SECOND_REVIEW", reason: COMMENT.reason },
    });
    const stored = await prisma.request.findUniqueOrThrow({ where: { id: r.id } });
    expect(stored.secondReviewerId).toBe(r2.id);
    expect(await state(r.id)).toEqual({ status: "SECOND_REVIEW", decisions: 1 });
  });

  // T-07-05 (AC-07-2, D-35) — round-robin by approval order, not by submit order.
  it("picks second reviewers round-robin in the order of the stage-1 approvals", async () => {
    const r3 = await createUser({ role: "REVIEWER", department: "ENGINEERING", name: "Ekkachai" });
    const x = await makeRequest(requester, r1, { submittedAt: new Date("2026-11-20T01:00:00Z") });
    const y = await makeRequest(requester, r1, { submittedAt: new Date("2026-11-20T02:00:00Z") });
    const agent = await signedIn(r1);

    const first = await agent.post(`/api/requests/${y.id}/approve`).send(COMMENT);
    const second = await agent.post(`/api/requests/${x.id}/approve`).send(COMMENT);

    expect(first.body.secondReviewer).toEqual(ref(r2));
    expect(second.body.secondReviewer).toEqual(ref(r3));
  });

  // T-07-09 (AC-07-6, D-36)
  it("refuses the stage-1 approval when nobody can take stage 2, and still allows a reject", async () => {
    await prisma.user.update({ where: { id: r2.id }, data: { department: "FINANCE" } });
    const r = await makeRequest(requester, r1);
    const agent = await signedIn(r1);

    const approve = await agent.post(`/api/requests/${r.id}/approve`).send(COMMENT);

    expect(approve.status).toBe(409);
    expect(approve.body).toEqual({ error: "CONFLICT", message: "No second reviewer is available in this department" });
    expect(await state(r.id)).toEqual({ status: "SUBMITTED", decisions: 0 });

    const reject = await agent.post(`/api/requests/${r.id}/reject`).send({ reason: "Over the yearly budget" });
    expect(reject.status).toBe(200);
    expect(reject.body.status).toBe("REJECTED");
  });
});

describe("stage 2 (F-07)", () => {
  // T-07-06 (AC-07-3)
  it("moves the request from the stage-1 queue to the second reviewer's queue", async () => {
    const waiting = await makeRequest(requester, r1, { second: r2 });
    const mine = await makeRequest(requester, r2, { amount: "1500.00", submittedAt: new Date("2026-11-21T03:00:00Z") });

    const q1 = await (await signedIn(r1)).get("/api/reviews/queue");
    const q2 = await (await signedIn(r2)).get("/api/reviews/queue");

    expect(q1.body.requests).toEqual([]);
    expect(q2.body.requests.map((r: { id: string; stage: number }) => [r.id, r.stage])).toEqual([
      [waiting.id, 2],
      [mine.id, 1],
    ]);
  });

  // T-07-06 (AC-07-3) — F-08 filters are ANDed with the whole two-stage condition.
  it("applies the queue filters to both stages", async () => {
    await makeRequest(requester, r1, { second: r2, category: "SUPPLIES" });
    const travel = await makeRequest(requester, r1, { second: r2, category: "TRAVEL" });

    const res = await (await signedIn(r2)).get("/api/reviews/queue?category=TRAVEL");

    expect(res.body.requests.map((r: { id: string }) => r.id)).toEqual([travel.id]);
  });

  // T-07-07 (AC-07-4)
  it("lets the second reviewer approve or reject", async () => {
    const a = await makeRequest(requester, r1, { second: r2 });
    const b = await makeRequest(requester, r1, { second: r2 });
    const agent = await signedIn(r2);

    const approved = await agent.post(`/api/requests/${a.id}/approve`).send(COMMENT);
    const rejected = await agent.post(`/api/requests/${b.id}/reject`).send({ reason: "Not in this year's plan" });

    expect(approved.status).toBe(200);
    expect(approved.body).toMatchObject({
      status: "APPROVED",
      decision: { action: "APPROVE", fromStatus: "SECOND_REVIEW", toStatus: "APPROVED", actor: ref(r2) },
    });
    expect(await state(a.id)).toEqual({ status: "APPROVED", decisions: 2 });
    expect(rejected.status).toBe(200);
    expect(rejected.body.decision).toMatchObject({ action: "REJECT", fromStatus: "SECOND_REVIEW", toStatus: "REJECTED" });
    expect(await state(b.id)).toEqual({ status: "REJECTED", decisions: 2 });
  });

  // T-07-08 (AC-07-5, D-37, D-10)
  it("keeps stage 2 for the second reviewer only, and lets both reviewers read it", async () => {
    const outsider = await createUser({ role: "REVIEWER", department: "ENGINEERING" });
    const r = await makeRequest(requester, r1, { second: r2 });
    const out = await signedIn(outsider);

    const asStage1 = await (await signedIn(r1)).post(`/api/requests/${r.id}/approve`).send(COMMENT);
    const asRequester = await (await signedIn(requester)).post(`/api/requests/${r.id}/approve`).send(COMMENT);
    const asOutsider = await out.post(`/api/requests/${r.id}/approve`).send(COMMENT);
    const outsiderRead = await out.get(`/api/requests/${r.id}`);
    // D-37 with F-06: stage 2 has approve and reject only.
    const returned = await (await signedIn(r2))
      .post(`/api/requests/${r.id}/return`)
      .send({ reason: "Please attach the quote" });
    const secondRead = await (await signedIn(r2)).get(`/api/requests/${r.id}`);

    expect(asStage1.status).toBe(403);
    expect(asStage1.body).toEqual({ error: "FORBIDDEN", message: "The second approval must come from another reviewer" });
    expect(asRequester.status).toBe(403);
    expect(asOutsider.status).toBe(404);
    expect(asOutsider.body).toEqual(NOT_FOUND);
    expect(outsiderRead.status).toBe(404);
    expect(returned.status).toBe(409);
    expect(returned.body).toEqual({ error: "CONFLICT", message: "This request is already SECOND_REVIEW" });
    expect(secondRead.status).toBe(200);
    expect(secondRead.body).toMatchObject({ status: "SECOND_REVIEW", secondReviewer: ref(r2), needsSecondApproval: true });
    expect(await state(r.id)).toEqual({ status: "SECOND_REVIEW", decisions: 1 });
  });

  // T-07-10 (AC-07-7, BR-07) — same forced overlap as T-04-12.
  it("stores only one of two simultaneous stage-2 approvals", async () => {
    const r = await makeRequest(requester, r1, { second: r2 });
    const [a, b] = [await signedIn(r2), await signedIn(r2)];
    await prisma.$executeRawUnsafe(`
      CREATE FUNCTION slow_request_update() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN PERFORM pg_sleep(0.5); RETURN NEW; END $$`);
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER slow_request_update BEFORE UPDATE ON "Request"
      FOR EACH ROW EXECUTE FUNCTION slow_request_update()`);
    try {
      const results = await Promise.all([
        a.post(`/api/requests/${r.id}/approve`).send(COMMENT),
        b.post(`/api/requests/${r.id}/approve`).send(COMMENT),
      ]);

      expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
      expect(await state(r.id)).toEqual({ status: "APPROVED", decisions: 2 });
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER slow_request_update ON "Request"`);
      await prisma.$executeRawUnsafe(`DROP FUNCTION slow_request_update()`);
    }
  });

  // T-07-11 (AC-07-8, BR-08 at stage 2)
  it("needs the BR-08 comment for the second approval too", async () => {
    const r = await makeRequest(requester, r1, { second: r2 });

    const res = await (await signedIn(r2)).post(`/api/requests/${r.id}/approve`).send({});

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "VALIDATION_ERROR", message: HIGH_VALUE, details: [{ field: "reason", message: HIGH_VALUE }] });
    expect(await state(r.id)).toEqual({ status: "SECOND_REVIEW", decisions: 1 });
  });
});
