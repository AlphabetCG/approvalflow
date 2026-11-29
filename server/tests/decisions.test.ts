import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";
import { requiresApproveComment, requiresSecondApproval, validateDecision } from "../src/requests/decision-validation";
import { nextStatus } from "../src/requests/transitions";

describe("nextStatus (F-04 state machine)", () => {
  // T-04-01 (AC-04-8, BR-02)
  it.each([
    ["SUBMITTED", "APPROVE", "APPROVED"],
    ["SUBMITTED", "REJECT", "REJECTED"],
    ["APPROVED", "APPROVE", null],
    ["APPROVED", "REJECT", null],
    ["REJECTED", "APPROVE", null],
    ["REJECTED", "REJECT", null],
  ] as const)("%s + %s -> %s", (from, action, to) => {
    expect(nextStatus(from, action)).toBe(to);
  });
});

const errorsFor = (action: "APPROVE" | "REJECT", body: unknown) => {
  const result = validateDecision(action, body);
  return result.ok ? [] : result.errors.map((e) => e.field);
};

describe("validateDecision: reject (BR-03, D-14)", () => {
  // T-04-02 (AC-04-4)
  it.each([
    ["no body", undefined],
    ["an empty object", {}],
    ["a blank reason", { reason: "     " }],
    ["9 characters", { reason: "123456789" }],
    ["9 characters plus spaces", { reason: "   123456789   " }],
    ["1001 characters", { reason: "x".repeat(1001) }],
    ["a number", { reason: 1234567890 }],
  ])("rejects %s", (_name, body) => {
    expect(errorsFor("REJECT", body)).toEqual(["reason"]);
  });

  it.each([
    ["10 characters", "1234567890"],
    ["1000 characters", "x".repeat(1000)],
  ])("accepts %s", (_name, reason) => {
    expect(validateDecision("REJECT", { reason })).toEqual({ ok: true, reason });
  });

  it("trims the reason", () => {
    expect(validateDecision("REJECT", { reason: "  Missing receipt  " })).toEqual({
      ok: true,
      reason: "Missing receipt",
    });
  });
});

describe("validateDecision: approve (D-14)", () => {
  // T-04-03 (AC-04-4)
  it.each([
    ["no body", undefined],
    ["an empty object", {}],
    ["a blank comment", { reason: "   " }],
  ])("accepts %s with no comment", (_name, body) => {
    expect(validateDecision("APPROVE", body)).toEqual({ ok: true, reason: null });
  });

  it("keeps a short comment, trimmed", () => {
    expect(validateDecision("APPROVE", { reason: "  OK  " })).toEqual({ ok: true, reason: "OK" });
  });

  it.each([
    ["1001 characters", { reason: "x".repeat(1001) }],
    ["a number", { reason: 5 }],
  ])("rejects a comment of %s", (_name, body) => {
    expect(errorsFor("APPROVE", body)).toEqual(["reason"]);
  });
});

// T-04-24 (AC-04-13, BR-08) — CR-01: the threshold is exact on Decimal values.
describe("requiresApproveComment (CR-01)", () => {
  it.each([
    ["20000.00", false],
    ["20000.01", true],
    ["0.01", false],
    ["100000.00", true],
  ])("%s THB -> %s", (amount, expected) => {
    expect(requiresApproveComment(new Prisma.Decimal(amount))).toBe(expected);
  });
});

// F-06 (contract docs/sprints/sprint-2/F-06.md v1.1, D-29).
describe("nextStatus: return (F-06)", () => {
  // T-06-01 (AC-06-1, AC-06-4)
  it.each([
    ["SUBMITTED", "RETURN", "RETURNED"],
    ["RETURNED", "APPROVE", null],
    ["RETURNED", "REJECT", null],
    ["RETURNED", "RETURN", null],
    ["APPROVED", "RETURN", null],
  ] as const)("%s + %s -> %s", (from, action, to) => {
    expect(nextStatus(from, action)).toBe(to);
  });
});

describe("validateDecision: return (F-06, BR-03)", () => {
  const SHORT = "A return needs a reason of at least 10 characters";
  // T-06-02 (AC-06-2)
  it.each([
    ["no body", undefined, SHORT],
    ["a blank reason", { reason: "   " }, SHORT],
    ["9 characters", { reason: "123456789" }, SHORT],
    ["1001 characters", { reason: "x".repeat(1001) }, "Reason must be at most 1000 characters"],
  ])("refuses %s", (_name, body, message) => {
    expect(validateDecision("RETURN", body)).toEqual({ ok: false, errors: [{ field: "reason", message }] });
  });

  it("accepts 10 characters and trims the reason", () => {
    expect(validateDecision("RETURN", { reason: "  1234567890  " })).toEqual({ ok: true, reason: "1234567890" });
  });
});

// T-07-01 (AC-07-1, AC-07-2, D-02) — F-07: the second-stage threshold is exact on Decimal values.
describe("requiresSecondApproval (F-07)", () => {
  it.each([
    ["50000.00", false],
    ["50000.01", true],
    ["100000.00", true],
    ["0.01", false],
  ])("%s THB -> %s", (amount, expected) => {
    expect(requiresSecondApproval(new Prisma.Decimal(amount))).toBe(expected);
  });
});

// T-07-02 (AC-07-4, D-34) — F-07: SECOND_REVIEW ends in APPROVED or REJECTED.
describe("nextStatus from SECOND_REVIEW (F-07)", () => {
  it.each([
    ["SECOND_REVIEW", "APPROVE", "APPROVED"],
    ["SECOND_REVIEW", "REJECT", "REJECTED"],
    ["SECOND_REVIEW", "RETURN", null], // D-37: no return at stage 2 (F-06 + F-07)
    ["APPROVED", "APPROVE", null],
  ] as const)("%s + %s -> %s", (from, action, to) => {
    expect(nextStatus(from, action)).toBe(to);
  });
});
