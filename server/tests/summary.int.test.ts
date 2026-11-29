// F-09: GET /api/reviews/summary (contract docs/sprints/sprint-3/F-09.md v1.1, D-39..D-42).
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

// A request decided by `reviewer` at `at`, stored directly with its two history rows
// (SUBMIT by the requester, then the decision), as F-02 and F-04 write them.
async function decided(
  requester: TestUser,
  reviewer: TestUser,
  action: "APPROVE" | "REJECT",
  amount: string,
  at = new Date("2026-11-15T03:00:00.000Z"),
) {
  const submittedAt = new Date(at.getTime() - 60 * 60 * 1000);
  const toStatus = action === "APPROVE" ? "APPROVED" : "REJECTED";
  return prisma.request.create({
    data: {
      requesterId: requester.id,
      reviewerId: reviewer.id,
      title: `${action} ${amount}`,
      category: "TRAVEL",
      amount,
      description: "Summary test request",
      status: toStatus,
      submittedAt,
      history: {
        create: [
          { actorId: requester.id, action: "SUBMIT", toStatus: "SUBMITTED", createdAt: submittedAt },
          {
            actorId: reviewer.id,
            action,
            fromStatus: "SUBMITTED",
            toStatus,
            reason: action === "REJECT" ? "Over the yearly budget" : null,
            createdAt: at,
          },
        ],
      },
    },
  });
}

const bkk = (local: string) => new Date(`${local}+07:00`);
const zero = { approved: 0, rejected: 0, returned: 0, total: 0, approvedAmount: "0.00" };

let requester: TestUser;
let reviewer: TestUser;
let other: TestUser;

beforeEach(async () => {
  await resetDb();
  requester = await createUser({ role: "REQUESTER", department: "ENGINEERING" });
  reviewer = await createUser({ role: "REVIEWER", department: "ENGINEERING" });
  other = await createUser({ role: "REVIEWER", department: "ENGINEERING" });
});
afterAll(() => prisma.$disconnect());

async function threeDecisions() {
  await decided(requester, reviewer, "APPROVE", "1500.00");
  await decided(requester, reviewer, "APPROVE", "20000.50");
  await decided(requester, reviewer, "REJECT", "700.00");
}

const T09_02 = { from: null, to: null, approved: 2, rejected: 1, returned: 0, total: 3, approvedAmount: "21500.50" };

describe("GET /api/reviews/summary (F-09)", () => {
  // T-09-02 (AC-09-1)
  it("counts my decisions by outcome and sums the approved amounts", async () => {
    await threeDecisions();

    const res = await (await signedIn(reviewer)).get("/api/reviews/summary");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(T09_02);
  });

  // T-09-03 (AC-09-2, D-39, D-40, D-28)
  it("counts only my own decisions and ignores other parameters", async () => {
    await threeDecisions();
    await decided(requester, other, "APPROVE", "9999.99");
    await decided(reviewer, other, "REJECT", "50.00"); // my SUBMIT row, other's decision
    const agent = await signedIn(reviewer);

    const asOther = await agent.get(`/api/reviews/summary?actorId=${other.id}&reviewerId=${other.id}`);
    const withFilters = await agent.get("/api/reviews/summary?status=APPROVED&category=travel");

    expect(asOther.status).toBe(200);
    expect(asOther.body).toEqual(T09_02);
    expect(withFilters.status).toBe(200);
    expect(withFilters.body).toEqual(T09_02);
  });

  // T-09-04 (AC-09-3, D-41) — inclusive Bangkok days on the decision time.
  it("limits the summary to decisions inside inclusive Bangkok days", async () => {
    await decided(requester, reviewer, "APPROVE", "1.00", bkk("2026-11-09T23:59:59.999"));
    await decided(requester, reviewer, "APPROVE", "2.00", bkk("2026-11-10T00:00:00.000"));
    await decided(requester, reviewer, "REJECT", "4.00", bkk("2026-11-20T23:59:59.999"));
    await decided(requester, reviewer, "APPROVE", "8.00", bkk("2026-11-21T00:00:00.000"));
    const agent = await signedIn(reviewer);

    const both = await agent.get("/api/reviews/summary?from=2026-11-10&to=2026-11-20");
    const fromOnly = await agent.get("/api/reviews/summary?from=2026-11-10");
    const toOnly = await agent.get("/api/reviews/summary?to=2026-11-20");

    expect(both.body).toEqual({
      from: "2026-11-10",
      to: "2026-11-20",
      approved: 1,
      rejected: 1,
      returned: 0,
      total: 2,
      approvedAmount: "2.00",
    });
    expect(fromOnly.body).toMatchObject({ from: "2026-11-10", to: null, total: 3, approvedAmount: "10.00" });
    expect(toOnly.body).toMatchObject({ from: null, to: "2026-11-20", total: 3, approvedAmount: "3.00" });
  });

  // T-09-05 (AC-09-4)
  it.each([
    ["from=2026-02-30", "from", "From must be a date (YYYY-MM-DD)"],
    ["from=2026-11-21&to=2026-11-20", "to", "To must not be before From"],
    ["to=2026-11-01&to=2026-11-02", "to", "To can be given only once"],
  ])("answers 400 for ?%s", async (query, field, message) => {
    const res = await (await signedIn(reviewer)).get(`/api/reviews/summary?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "VALIDATION_ERROR", message, details: [{ field, message }] });
  });

  // T-09-06 (AC-09-5)
  it("needs a session and the REVIEWER role", async () => {
    expect((await request(app).get("/api/reviews/summary")).status).toBe(401);
    const asRequester = await (await signedIn(requester)).get("/api/reviews/summary");
    expect(asRequester.status).toBe(403);
    expect(asRequester.body.error).toBe("FORBIDDEN");
  });

  // T-09-07 (AC-09-6)
  it("answers zeros when I have no decisions", async () => {
    await decided(requester, other, "APPROVE", "100.00");

    const res = await (await signedIn(reviewer)).get("/api/reviews/summary");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ from: null, to: null, ...zero });
  });
});
