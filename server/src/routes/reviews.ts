// F-04: GET /api/reviews/queue. F-08: category / from / to filters, no status (D-25).
// F-09: GET /api/reviews/summary, the caller's own decisions (D-39..D-42).
import { Router } from "express";
import { requireRole } from "../auth/middleware";
import { badRequest } from "../http";
import { listQueue } from "../requests/decide";
import { parseDateRange, parseRequestFilters } from "../requests/filters";
import { summarizeDecisions } from "../reviews/summary";

export const reviewsRouter = Router();

reviewsRouter.get("/queue", requireRole("REVIEWER"), async (req, res) => {
  const filters = parseRequestFilters(req.query as Record<string, unknown>, { allowStatus: false });
  if (!filters.ok) throw badRequest(filters.errors.map((e) => e.message).join("; "), filters.errors);
  res.json({ requests: await listQueue(req.user!.id, filters.value) });
});

reviewsRouter.get("/summary", requireRole("REVIEWER"), async (req, res) => {
  // Only from / to are read; status, category and anything else are ignored (F-09 v1.1).
  const query = req.query as Record<string, unknown>;
  const range = parseDateRange({ from: query.from, to: query.to });
  if (range.errors.length > 0) throw badRequest(range.errors.map((e) => e.message).join("; "), range.errors);
  const at = (v: unknown) => (typeof v === "string" && v !== "" ? v : null);
  res.json({ from: at(query.from), to: at(query.to), ...(await summarizeDecisions(req.user!.id, range.value)) });
});
