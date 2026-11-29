// T-09-01 (AC-09-1, AC-09-6, AC-09-7): tally, F-09 v1.1 (D-40, D-42).
import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { DECISION_ACTIONS, tally } from "../src/reviews/summary";

const row = (action: string, amount: string) => ({ action, amount: new Prisma.Decimal(amount) });

describe("tally (F-09)", () => {
  it("gives zeros and 0.00 for no decisions", () => {
    expect(tally([])).toEqual({ approved: 0, rejected: 0, returned: 0, total: 0, approvedAmount: "0.00" });
  });

  it("counts by outcome and sums approved amounts as Decimal", () => {
    expect(tally([row("APPROVE", "0.10"), row("APPROVE", "0.20"), row("REJECT", "5.00")])).toEqual({
      approved: 2,
      rejected: 1,
      returned: 0,
      total: 3,
      approvedAmount: "0.30",
    });
  });

  it("counts RETURN rows as returned", () => {
    expect(tally([row("RETURN", "10.00")])).toMatchObject({ returned: 1, total: 1, approvedAmount: "0.00" });
  });

  it("treats APPROVE and REJECT as decisions, never SUBMIT", () => {
    expect(DECISION_ACTIONS).toEqual(expect.arrayContaining(["APPROVE", "REJECT"]));
    expect(DECISION_ACTIONS).not.toContain("SUBMIT");
  });
});
