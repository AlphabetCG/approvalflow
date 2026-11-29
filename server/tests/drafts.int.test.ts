// F-05: drafts and editing rules (contract docs/sprints/sprint-2/F-05.md v2).
// POST /api/requests/drafts, PATCH /api/requests/:id, POST /api/requests/:id/submit.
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

const NOT_FOUND = { error: "NOT_FOUND", message: "Request not found" };
// F-06 (D-32) revised the message when RETURNED became editable.
const ONLY_DRAFT = { error: "CONFLICT", message: "Only a draft or a returned request can be edited" };

async function signedIn(user: TestUser) {
  const agent = request.agent(app);
  await loginAs(agent, user);
  return agent;
}

// Saves a draft through the API and returns its id.
async function saveDraft(user: TestUser, body: object = validBody): Promise<string> {
  const res = await (await signedIn(user)).post("/api/requests/drafts").send(body);
  expect(res.status).toBe(201);
  return res.body.id as string;
}

const stored = (id: string) =>
  prisma.request.findUniqueOrThrow({
    where: { id },
    include: { history: { orderBy: [{ createdAt: "asc" }, { id: "asc" }] } },
  });

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

let requester: TestUser;
let reviewer1: TestUser;
let reviewer2: TestUser;

beforeEach(async () => {
  await resetDb();
  requester = await createUser({ role: "REQUESTER", department: "ENGINEERING" });
  reviewer1 = await createUser({ role: "REVIEWER", department: "ENGINEERING" });
  reviewer2 = await createUser({ role: "REVIEWER", department: "ENGINEERING" });
});
afterAll(() => prisma.$disconnect());

describe("POST /api/requests/drafts (F-05)", () => {
  // T-05-02 (AC-05-1)
  it("stores a valid draft without reviewer or submit time, with one CREATE_DRAFT row", async () => {
    const res = await (await signedIn(requester)).post("/api/requests/drafts").send(validBody);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Conference travel",
      category: "TRAVEL",
      amount: "1500.00",
      description: "Train tickets to the conference",
      status: "DRAFT",
      submittedAt: null,
      requester: { id: requester.id, email: requester.email },
      reviewer: null,
    });
    const r = await stored(res.body.id);
    expect(r.status).toBe("DRAFT");
    expect(r.reviewerId).toBeNull();
    expect(r.submittedAt).toBeNull();
    expect(r.history).toHaveLength(1);
    expect(r.history[0]).toMatchObject({
      actorId: requester.id,
      action: "CREATE_DRAFT",
      fromStatus: null,
      toStatus: "DRAFT",
      reason: null,
    });
  });

  // T-05-03 (AC-05-1)
  it("lets a reviewer save a draft; no reviewer is picked yet", async () => {
    const res = await (await signedIn(reviewer1)).post("/api/requests/drafts").send(validBody);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ status: "DRAFT", reviewer: null, submittedAt: null });
    expect(res.body.requester.id).toBe(reviewer1.id);
  });

  // T-05-04 (AC-05-2, F-02 AC-02-8)
  it.each([
    ["amount 0", { ...validBody, amount: 0 }, ["amount"]],
    ["amount over 100,000", { ...validBody, amount: 100000.01 }, ["amount"]],
    ["blank title", { ...validBody, title: "   " }, ["title"]],
  ])("rejects a draft with %s and stores nothing", async (_name, body, fields) => {
    const res = await (await signedIn(requester)).post("/api/requests/drafts").send(body);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("VALIDATION_ERROR");
    expect(res.body.details.map((d: { field: string }) => d.field)).toEqual(fields);
    expect(await prisma.request.count()).toBe(0);
    expect(await prisma.requestHistory.count()).toBe(0);
  });

  it("ignores status, requesterId and reviewerId in the body", async () => {
    const res = await (await signedIn(requester))
      .post("/api/requests/drafts")
      .send({ ...validBody, status: "APPROVED", requesterId: reviewer1.id, reviewerId: reviewer2.id });

    expect(res.status).toBe(201);
    const r = await stored(res.body.id);
    expect(r).toMatchObject({ status: "DRAFT", requesterId: requester.id, reviewerId: null });
  });
});

describe("PATCH /api/requests/:id (F-05)", () => {
  const changed = { title: "Workshop travel", category: "TRAINING", amount: 20000.01, description: "Two-day workshop" };

  // T-05-05 (AC-05-3)
  it("saves an edit of my draft, keeps DRAFT and writes no history row", async () => {
    const id = await saveDraft(requester);

    const res = await (await signedIn(requester)).patch(`/api/requests/${id}`).send(changed);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id,
      title: "Workshop travel",
      category: "TRAINING",
      amount: "20000.01",
      description: "Two-day workshop",
      status: "DRAFT",
      reviewer: null,
      submittedAt: null,
    });
    const r = await stored(id);
    expect(r).toMatchObject({ title: "Workshop travel", status: "DRAFT" });
    expect(r.amount.toFixed(2)).toBe("20000.01");
    expect(r.history).toHaveLength(1);
  });

  // T-05-06 (AC-05-2)
  it("rejects an invalid edit with details and changes nothing", async () => {
    const id = await saveDraft(requester);

    const res = await (await signedIn(requester))
      .patch(`/api/requests/${id}`)
      .send({ title: "Workshop travel", category: "TRAINING", amount: 0 });

    expect(res.status).toBe(400);
    expect(res.body.details.map((d: { field: string }) => d.field).sort()).toEqual(["amount", "description"]);
    const r = await stored(id);
    expect(r).toMatchObject({ title: "Conference travel", category: "TRAVEL", description: validBody.description });
    expect(r.amount.toFixed(2)).toBe("1500.00");
  });

  // T-05-07 (AC-05-4, BR-05)
  it("refuses to edit a request that is not a draft", async () => {
    const agent = await signedIn(requester);
    const submitted = await agent.post("/api/requests").send(validBody);
    expect(submitted.status).toBe(201);
    const approved = await agent.post("/api/requests").send(validBody);
    const rejected = await agent.post("/api/requests").send(validBody);
    await prisma.request.update({ where: { id: approved.body.id }, data: { status: "APPROVED" } });
    await prisma.request.update({ where: { id: rejected.body.id }, data: { status: "REJECTED" } });

    for (const id of [submitted.body.id, approved.body.id, rejected.body.id]) {
      const before = await stored(id);
      const res = await agent.patch(`/api/requests/${id}`).send(changed);
      expect(res.status).toBe(409);
      expect(res.body).toEqual(ONLY_DRAFT);
      expect(await stored(id)).toEqual(before);
    }
  });
});

describe("Draft privacy (F-05, D-21)", () => {
  // T-05-08 (AC-05-5) — guard: 404 before and after the change.
  // Before F-05 no draft can be saved, so the id is then a placeholder and every
  // call must still answer the unknown-id 404: the test passes before and after.
  it("answers 404 with the unknown-id body to anyone but the requester", async () => {
    const created = await (await signedIn(requester)).post("/api/requests/drafts").send(validBody);
    const id: string = created.body.id ?? "no-draft-before-f05";
    const snapshot = () => prisma.request.findUnique({ where: { id }, include: { history: true } });
    const before = await snapshot();
    const otherRequester = await createUser({ role: "REQUESTER", department: "ENGINEERING" });

    for (const user of [otherRequester, reviewer1]) {
      const agent = await signedIn(user);
      for (const res of [
        await agent.get(`/api/requests/${id}`),
        await agent.patch(`/api/requests/${id}`).send(validBody),
        await agent.post(`/api/requests/${id}/submit`).send({}),
      ]) {
        expect(res.status).toBe(404);
        expect(res.body).toEqual(NOT_FOUND);
      }
    }
    const agent = await signedIn(requester);
    for (const res of [
      await agent.patch("/api/requests/unknown-id").send(validBody),
      await agent.post("/api/requests/unknown-id/submit").send({}),
    ]) {
      expect(res.status).toBe(404);
      expect(res.body).toEqual(NOT_FOUND);
    }
    expect(await snapshot()).toEqual(before);
  });
});

describe("POST /api/requests/:id/submit (F-05)", () => {
  // T-05-09 (AC-05-6)
  it("submits my draft: reviewer assigned, submit time set, SUBMIT row, in the reviewer's queue", async () => {
    const id = await saveDraft(requester);

    const res = await (await signedIn(requester)).post(`/api/requests/${id}/submit`).send({});

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("SUBMITTED");
    expect([reviewer1.id, reviewer2.id]).toContain(res.body.reviewer.id);
    expect(new Date(res.body.submittedAt).toISOString()).toBe(res.body.submittedAt);
    const r = await stored(id);
    expect(r.history.map((h) => [h.action, h.fromStatus, h.toStatus])).toEqual([
      ["CREATE_DRAFT", null, "DRAFT"],
      ["SUBMIT", "DRAFT", "SUBMITTED"],
    ]);
    expect(r.history[1].actorId).toBe(requester.id);

    const assigned = res.body.reviewer.id === reviewer1.id ? reviewer1 : reviewer2;
    const queue = await (await signedIn(assigned)).get("/api/reviews/queue");
    expect(queue.body.requests.map((q: { id: string }) => q.id)).toEqual([id]);
  });

  // T-05-10 (AC-05-6, D-01, D-19)
  it("does not count a draft in the round-robin until it is submitted", async () => {
    const agent = await signedIn(requester);
    const first = await agent.post("/api/requests").send(validBody);
    expect(first.body.reviewer.id).toBe(reviewer1.id);
    const draftId = await saveDraft(requester);
    const second = await agent.post("/api/requests").send(validBody);

    const draft = await agent.post(`/api/requests/${draftId}/submit`).send({});

    expect(second.body.reviewer.id).toBe(reviewer2.id);
    expect(draft.status).toBe(200);
    expect(draft.body.reviewer.id).toBe(reviewer1.id);
  });

  // T-05-11 (AC-05-7)
  it("never lists a draft in a review queue", async () => {
    await saveDraft(requester);
    await saveDraft(await createUser({ role: "REQUESTER", department: "ENGINEERING" }));

    for (const r of [reviewer1, reviewer2]) {
      const queue = await (await signedIn(r)).get("/api/reviews/queue");
      expect(queue.status).toBe(200);
      expect(queue.body.requests).toEqual([]);
    }
    expect(await prisma.request.count()).toBe(2);
  });

  // T-05-12 (AC-05-8)
  it("refuses to submit when nobody in the department can review, keeping the draft", async () => {
    const lonely = await createUser({ role: "REVIEWER", department: "FINANCE" });
    const id = await saveDraft(lonely);

    const res = await (await signedIn(lonely)).post(`/api/requests/${id}/submit`).send({});

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: "CONFLICT", message: "No reviewer is available in your department" });
    const r = await stored(id);
    expect(r).toMatchObject({ status: "DRAFT", reviewerId: null, submittedAt: null });
    expect(r.history).toHaveLength(1);
  });

  // T-05-13 (AC-05-9, BR-07)
  it("refuses a second submit of the same request", async () => {
    const id = await saveDraft(requester);
    const agent = await signedIn(requester);
    expect((await agent.post(`/api/requests/${id}/submit`).send({})).status).toBe(200);

    const again = await agent.post(`/api/requests/${id}/submit`).send({});

    expect(again.status).toBe(409);
    expect(again.body).toEqual({ error: "CONFLICT", message: "This request is already SUBMITTED" });
    expect((await stored(id)).history.filter((h) => h.action === "SUBMIT")).toHaveLength(1);
  });

  // T-05-13 (AC-05-9, BR-07) — a slow-update trigger forces the overlap, as T-04-12.
  it("lets only one of two simultaneous submits succeed", async () => {
    const id = await saveDraft(requester);
    const a = await signedIn(requester);
    const b = await signedIn(requester);
    await prisma.$executeRawUnsafe(`
      CREATE FUNCTION slow_request_update() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN PERFORM pg_sleep(0.5); RETURN NEW; END $$`);
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER slow_request_update BEFORE UPDATE ON "Request"
      FOR EACH ROW EXECUTE FUNCTION slow_request_update()`);
    try {
      const results = await Promise.all([
        a.post(`/api/requests/${id}/submit`).send({}),
        b.post(`/api/requests/${id}/submit`).send({}),
      ]);
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER slow_request_update ON "Request"`);
      await prisma.$executeRawUnsafe(`DROP FUNCTION slow_request_update()`);
    }
    expect((await stored(id)).history.filter((h) => h.action === "SUBMIT")).toHaveLength(1);
  });
});

describe("GET /api/requests/mine with drafts (F-05, D-23)", () => {
  // T-05-14 (AC-05-10)
  it("lists drafts first, newest created first, then the rest by submit time", async () => {
    const agent = await signedIn(requester);
    const olderSubmitted = await agent.post("/api/requests").send({ ...validBody, title: "Older submitted" });
    await pause(20);
    const olderDraft = await saveDraft(requester, { ...validBody, title: "Older draft" });
    await pause(20);
    const newerSubmitted = await agent.post("/api/requests").send({ ...validBody, title: "Newer submitted" });
    await pause(20);
    const newerDraft = await saveDraft(requester, { ...validBody, title: "Newer draft" });

    const res = await agent.get("/api/requests/mine");

    expect(res.status).toBe(200);
    expect(res.body.requests.map((r: { id: string }) => r.id)).toEqual([
      newerDraft,
      olderDraft,
      newerSubmitted.body.id,
      olderSubmitted.body.id,
    ]);
    expect(res.body.requests[0]).toMatchObject({ status: "DRAFT", reviewer: null, submittedAt: null });
  });
});

describe("Drafts need a session (F-05)", () => {
  // T-05-15 (AC-05-11)
  it("answers 401 on all three endpoints and stores nothing", async () => {
    const id = await saveDraft(requester);
    const before = await stored(id);

    for (const res of [
      await request(app).post("/api/requests/drafts").send(validBody),
      await request(app).patch(`/api/requests/${id}`).send(validBody),
      await request(app).post(`/api/requests/${id}/submit`).send({}),
    ]) {
      expect(res.status).toBe(401);
    }
    expect(await prisma.request.count()).toBe(1);
    expect(await stored(id)).toEqual(before);
  });
});

describe("Request table constraint for drafts (F-05)", () => {
  // T-05-16 (AC-05-1): the database itself refuses a draft with a reviewer and a submitted request without one.
  it("rejects a DRAFT with a reviewer and a SUBMITTED request without one", async () => {
    const base = { ...validBody, category: "TRAVEL" as const, requesterId: requester.id };
    await expect(
      prisma.request.create({ data: { ...base, status: "DRAFT", reviewerId: reviewer1.id, submittedAt: new Date() } }),
    ).rejects.toThrow(/Request_status_reviewer_submitted/);
    await expect(prisma.request.create({ data: { ...base, status: "SUBMITTED" } })).rejects.toThrow(
      /Request_status_reviewer_submitted/,
    );
    expect(await prisma.request.count()).toBe(0);
  });
});
