// F-09: the signed-in reviewer's decision summary (D-39..D-42).
import { HistoryAction, Prisma, type PrismaClient } from "@prisma/client";
import { prisma as defaultDb } from "../db";
import type { DateRange } from "../requests/filters";

// D-40: history actions that are decisions. RETURN joins once F-06 adds it to the enum.
export const DECISION_ACTIONS = (["APPROVE", "REJECT", "RETURN"] as const).filter((a) =>
  (Object.values(HistoryAction) as string[]).includes(a),
) as HistoryAction[];

export interface DecisionCounts {
  approved: number;
  rejected: number;
  returned: number;
  total: number;
  // D-42: Decimal sum, sent with 2 decimals like every amount.
  approvedAmount: string;
}

// Pure counting of decision rows (T-09-01).
export function tally(rows: { action: string; amount: Prisma.Decimal }[]): DecisionCounts {
  let approvedAmount = new Prisma.Decimal(0);
  const counts = { approved: 0, rejected: 0, returned: 0 };
  for (const r of rows) {
    if (r.action === "APPROVE") {
      counts.approved += 1;
      approvedAmount = approvedAmount.plus(r.amount);
    } else if (r.action === "REJECT") counts.rejected += 1;
    else if (r.action === "RETURN") counts.returned += 1;
  }
  return {
    ...counts,
    total: counts.approved + counts.rejected + counts.returned,
    approvedAmount: approvedAmount.toFixed(2),
  };
}

// D-39: only the caller's own rows; D-41: the range applies to the decision time.
export async function summarizeDecisions(
  reviewerId: string,
  range: DateRange,
  db: PrismaClient = defaultDb,
): Promise<DecisionCounts> {
  const rows = await db.requestHistory.findMany({
    where: {
      actorId: reviewerId,
      action: { in: DECISION_ACTIONS },
      ...((range.submittedFrom || range.submittedBefore) && {
        createdAt: {
          ...(range.submittedFrom && { gte: range.submittedFrom }),
          ...(range.submittedBefore && { lt: range.submittedBefore }),
        },
      }),
    },
    select: { action: true, request: { select: { amount: true } } },
  });
  return tally(rows.map((r) => ({ action: r.action, amount: r.request.amount })));
}
