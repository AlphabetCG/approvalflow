// F-06: return and resubmit (contract docs/sprints/sprint-2/F-06.md v1.1).
// POST /api/requests/:id/return, resubmit through POST /api/requests/:id/submit,
// edit through PATCH /api/requests/:id.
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

const validBody = {
  title: "Conference travel",
  category: "TRAVEL",
  amount: 1500,
  description: "Train tickets to the conference",
};
const REASON = "Please attach the receipt";
const NOT_FOUND = { error: "NOT_FOUND", message: "Request not found" };
const SHORT = "A return needs a reason of at least 10 characters";

async function signedIn(user: TestUser) {
  const agent = request.agent(app);
  await loginAs(agent, user);
  return agent;
}

const snapshot = (id: string) =>
  prisma.request.findUniqueOrThrow({
    where: { id },
    include: { history: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] } },
  });

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

let requester: TestUser;
let reviewer: TestUser;

beforeEach(async () => {
  await resetDb();
  requester = await createUser({ role: "REQUESTER", department: "ENGINEERING" });
  // The only ENGINEERING reviewer, so F-02's round-robin always picks them.
  reviewer = await createUser({ role: "REVIEWER", department: "ENGINEERING" });
});
afterAll(() => prisma.$disconnect());

// Submitted through F-02, so it has its reviewer, submittedAt and SUBMIT row.
async function submitted(body: object = validBody): Promise<string> {
  const res = await (await signedIn(requester)).post("/api/requests").send({ ...validBody, ...body });
  expect(res.status).toBe(201);
  return res.body.id as string;
}

async function returned(body: object = validBody): Promise<string> {
  const id = await submitted(body);
  const res = await (await signedIn(reviewer)).post(`/api/requests/${id}/return`).send({ reason: REASON });
  expect(res.status).toBe(200);
  return id;
}

describe("POST /api/requests/:id/return (F-06)", () => {
  // T-06-03 (AC-06-1)
  it("returns a SUBMITTED request with the trimmed reason and one RETURN row", async () => {
    const id = await submitted();

    const res = await (await signedIn(reviewer)).post(`/api/requests/${id}/return`).send({ reason: `  ${REASON}  ` });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id,
      status: "RETURNED",
      decision: { action: "RETURN", fromStatus: "SUBMITTED", toStatus: "RETURNED", reason: REASON },
    });
    const r = await snapshot(id);
    expect(r.status).toBe("RETURNED");
    expect(r.history.map((h) => [h.action, h.actorId, h.reason])).toEqual([
      ["SUBMIT", requester.id, null],
      ["RETURN", reviewer.id, REASON],
    ]);
  });

  // T-06-04 (AC-06-2)
  it.each([
    ["no body", undefined, SHORT],
    ["a blank reason", { reason: "   " }, SHORT],
    ["9 characters", { reason: "123456789" }, SHORT],
    ["1001 characters", { reason: "x".repeat(1001) }, "Reason must be at most 1000 characters"],
  ])("refuses a return with %s and changes nothing", async (_name, body, message) => {
    const id = await submitted();

    const res = await (await signedIn(reviewer)).post(`/api/requests/${id}/return`).send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "VALIDATION_ERROR", message, details: [{ field: "reason", message }] });
    const r = await snapshot(id);
    expect(r.status).toBe("SUBMITTED");
    expect(r.history).toHaveLength(1);
  });

  // T-06-05 (AC-06-3)
  it("answers 404 / 403 / 401 to everyone but the assigned reviewer", async () => {
    const id = await submitted();
    const before = await snapshot(id);
    const otherDept = await createUser({ role: "REVIEWER", department: "FINANCE" });
    const sameDept = await createUser({ role: "REVIEWER", department: "ENGINEERING" });
    const send = async (user: TestUser, path = id) =>
      (await signedIn(user)).post(`/api/requests/${path}/return`).send({ reason: REASON });

    for (const res of [await send(otherDept), await send(sameDept), await send(reviewer, "unknown-id")]) {
      expect(res.status).toBe(404);
      expect(res.body).toEqual(NOT_FOUND);
    }
    // A reviewer's own request (BR-01): sameDept submits, reviewer is assigned.
    const own = await (await signedIn(sameDept)).post("/api/requests").send(validBody);
    expect(own.body.reviewer.id).toBe(reviewer.id);
    const ownRes = await (await signedIn(sameDept)).post(`/api/requests/${own.body.id}/return`).send({ reason: REASON });
    expect(ownRes.status).toBe(403);
    expect(ownRes.body.message).toBe("You cannot decide on your own request");
    const asRequester = await send(requester);
    expect(asRequester.status).toBe(403);
    expect(asRequester.body.error).toBe("FORBIDDEN");
    expect((await request(app).post(`/api/requests/${id}/return`).send({ reason: REASON })).status).toBe(401);
    expect(await snapshot(id)).toEqual(before);
  });

  // T-06-06 (AC-06-4)
  it("refuses any decision on a RETURNED request, and a return of a decided one", async () => {
    const id = await returned();
    const agent = await signedIn(reviewer);
    const before = await snapshot(id);

    for (const action of ["approve", "reject", "return"]) {
      const res = await agent.post(`/api/requests/${id}/${action}`).send({ reason: "A valid reason here" });
      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: "CONFLICT", message: "This request is already RETURNED" });
    }
    expect(await snapshot(id)).toEqual(before);

    for (const [action, status] of [
      ["approve", "APPROVED"],
      ["reject", "REJECTED"],
    ]) {
      const other = await submitted();
      expect((await agent.post(`/api/requests/${other}/${action}`).send({ reason: "A valid reason here" })).status).toBe(
        200,
      );
      const res = await agent.post(`/api/requests/${other}/return`).send({ reason: REASON });
      expect(res.status).toBe(409);
      expect(res.body.message).toBe(`This request is already ${status}`);
    }
  });

  // T-06-07 (AC-06-4, BR-07) — a slow-update trigger forces the overlap, as T-04-12.
  it("lets only one of a simultaneous return and approve succeed", async () => {
    const id = await submitted();
    const a = await signedIn(reviewer);
    const b = await signedIn(reviewer);
    await prisma.$executeRawUnsafe(`
      CREATE FUNCTION slow_request_update() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN PERFORM pg_sleep(0.5); RETURN NEW; END $$`);
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER slow_request_update BEFORE UPDATE ON "Request"
      FOR EACH ROW EXECUTE FUNCTION slow_request_update()`);
    try {
      const results = await Promise.all([
        a.post(`/api/requests/${id}/return`).send({ reason: REASON }),
        b.post(`/api/requests/${id}/approve`).send({}),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER slow_request_update ON "Request"`);
      await prisma.$executeRawUnsafe(`DROP FUNCTION slow_request_update()`);
    }
    expect((await snapshot(id)).history.filter((h) => h.action !== "SUBMIT")).toHaveLength(1);
  });

  // T-06-08 (AC-06-5, D-33)
  it("keeps a RETURNED request out of the queue but readable by its reviewer", async () => {
    const id = await returned();
    const agent = await signedIn(reviewer);

    expect((await agent.get("/api/reviews/queue")).body.requests).toEqual([]);
    const detail = await agent.get(`/api/requests/${id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.status).toBe("RETURNED");
    expect(detail.body.history[1]).toMatchObject({ action: "RETURN", reason: REASON });
  });
});

describe("Edit and resubmit a RETURNED request (F-06)", () => {
  // T-06-09 (AC-06-6, D-32)
  it("lets the requester edit it, keeping RETURNED and writing no history row", async () => {
    const id = await returned();
    const agent = await signedIn(requester);

    const ok = await agent.patch(`/api/requests/${id}`).send({ ...validBody, description: "With the receipt attached" });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ status: "RETURNED", description: "With the receipt attached" });
    expect((await snapshot(id)).history).toHaveLength(2);

    const bad = await agent.patch(`/api/requests/${id}`).send({ ...validBody, amount: 0 });
    expect(bad.status).toBe(400);
    expect((await snapshot(id)).description).toBe("With the receipt attached");
  });

  // T-06-10 (AC-06-7, D-30, D-31)
  it("resubmits to the same reviewer, keeping submittedAt and its place in the queue", async () => {
    const older = await submitted({ title: "Older" });
    await pause(20);
    const id = await returned({ title: "Returned one" });
    await pause(20);
    const newer = await submitted({ title: "Newer" });
    const before = await snapshot(id);

    const res = await (await signedIn(requester)).post(`/api/requests/${id}/submit`).send({});

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "SUBMITTED", reviewer: { id: reviewer.id } });
    expect(res.body.submittedAt).toBe(before.submittedAt!.toISOString());
    const after = await snapshot(id);
    expect(after.reviewerId).toBe(reviewer.id);
    expect(after.history.at(-1)).toMatchObject({
      action: "RESUBMIT",
      fromStatus: "RETURNED",
      toStatus: "SUBMITTED",
      actorId: requester.id,
    });
    const queue = await (await signedIn(reviewer)).get("/api/reviews/queue");
    expect(queue.body.requests.map((q: { id: string }) => q.id)).toEqual([older, id, newer]);
  });

  // T-06-11 (AC-06-8)
  it("answers 404 to anyone but the requester, and 409 to a resubmit of a decided request", async () => {
    const id = await returned();
    const before = await snapshot(id);
    const otherRequester = await createUser({ role: "REQUESTER", department: "ENGINEERING" });

    for (const user of [reviewer, otherRequester]) {
      const agent = await signedIn(user);
      for (const res of [
        await agent.patch(`/api/requests/${id}`).send(validBody),
        await agent.post(`/api/requests/${id}/submit`).send({}),
      ]) {
        expect(res.status).toBe(404);
        expect(res.body).toEqual(NOT_FOUND);
      }
    }
    const agent = await signedIn(requester);
    expect((await agent.post("/api/requests/unknown-id/submit").send({})).status).toBe(404);
    expect(await snapshot(id)).toEqual(before);

    const approved = await submitted();
    await (await signedIn(reviewer)).post(`/api/requests/${approved}/approve`).send({});
    const res = await agent.post(`/api/requests/${approved}/submit`).send({});
    expect(res.status).toBe(409);
    expect(res.body.message).toBe("This request is already APPROVED");
  });

  // T-06-12 (AC-06-9)
  it("records Submitted, Returned, Resubmitted, Approved, oldest first", async () => {
    const id = await returned();
    const req = await signedIn(requester);
    await req.patch(`/api/requests/${id}`).send({ ...validBody, description: "Receipt attached" });
    await req.post(`/api/requests/${id}/submit`).send({});
    expect((await (await signedIn(reviewer)).post(`/api/requests/${id}/approve`).send({})).status).toBe(200);

    const detail = await req.get(`/api/requests/${id}`);
    expect(
      detail.body.history.map((h: { action: string; actor: { id: string }; fromStatus: string | null; toStatus: string }) => [
        h.action,
        h.actor.id,
        h.fromStatus,
        h.toStatus,
      ]),
    ).toEqual([
      ["SUBMIT", requester.id, null, "SUBMITTED"],
      ["RETURN", reviewer.id, "SUBMITTED", "RETURNED"],
      ["RESUBMIT", requester.id, "RETURNED", "SUBMITTED"],
      ["APPROVE", reviewer.id, "SUBMITTED", "APPROVED"],
    ]);
    expect(detail.body.history[1].reason).toBe(REASON);
  });

  // T-06-13 (AC-06-10, CR-01 / BR-08)
  it("still needs a comment to approve after an amount was raised above 20,000 while returned", async () => {
    const id = await returned({ amount: 15000 });
    const req = await signedIn(requester);
    expect((await req.patch(`/api/requests/${id}`).send({ ...validBody, amount: 20000.01 })).status).toBe(200);
    expect((await req.post(`/api/requests/${id}/submit`).send({})).status).toBe(200);
    const rev = await signedIn(reviewer);

    const noComment = await rev.post(`/api/requests/${id}/approve`).send({});
    expect(noComment.status).toBe(400);
    expect(noComment.body.message).toBe("Approving a request over 20,000 THB needs a comment of at least 10 characters");
    expect((await snapshot(id)).status).toBe("SUBMITTED");

    const ok = await rev.post(`/api/requests/${id}/approve`).send({ reason: "Budget line 4.2 agreed" });
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe("APPROVED");
  });
});
