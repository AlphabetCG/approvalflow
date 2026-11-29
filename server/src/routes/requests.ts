// F-02: POST /api/requests. F-03: GET /api/requests/mine, GET /api/requests/:id
// F-05: POST /api/requests/drafts, PATCH /api/requests/:id, POST /api/requests/:id/submit
import { Router } from "express";
import { requireAuth } from "../auth/middleware";
import { badRequest, notFound } from "../http";
import { parseRequestFilters } from "../requests/filters";
import { findReadableRequest, listMyRequests } from "../requests/read";
import { createDraft, submitDraft, submitRequest, updateDraft } from "../requests/submit";
import { validateSubmitRequest } from "../requests/validation";

export const requestsRouter = Router();

requestsRouter.post("/", requireAuth, async (req, res) => {
  const result = validateSubmitRequest(req.body);
  if (!result.ok) {
    throw badRequest(result.errors.map((e) => e.message).join("; "), result.errors);
  }
  // The requester is always the signed-in user, never a value from the body.
  res.status(201).json(await submitRequest(req.user!, result.value));
});

// F-05 (D-18): a draft passes the same validation as a submit. 401 → 400 → 201.
requestsRouter.post("/drafts", requireAuth, async (req, res) => {
  const result = validateSubmitRequest(req.body);
  if (!result.ok) throw badRequest(result.errors.map((e) => e.message).join("; "), result.errors);
  res.status(201).json(await createDraft(req.user!, result.value));
});

// F-05: edit a draft; the body carries all four fields (D-20). 401 → 400 → 404 → 409.
requestsRouter.patch("/:id", requireAuth, async (req, res) => {
  const result = validateSubmitRequest(req.body);
  if (!result.ok) throw badRequest(result.errors.map((e) => e.message).join("; "), result.errors);
  res.json(await updateDraft(req.user!, req.params.id as string, result.value));
});

// F-05: submit a draft (DRAFT → SUBMITTED, reviewer by D-01). Any body is ignored.
requestsRouter.post("/:id/submit", requireAuth, async (req, res) => {
  res.json(await submitDraft(req.user!, req.params.id as string));
});

// Registered before "/:id", so "mine" is never read as an id. F-08: optional filters.
requestsRouter.get("/mine", requireAuth, async (req, res) => {
  const filters = parseRequestFilters(req.query as Record<string, unknown>, { allowStatus: true });
  if (!filters.ok) throw badRequest(filters.errors.map((e) => e.message).join("; "), filters.errors);
  res.json({ requests: await listMyRequests(req.user!.id, filters.value) });
});

// D-10: not yours and not found give the same 404, so existence is not revealed.
requestsRouter.get("/:id", requireAuth, async (req, res) => {
  const request = await findReadableRequest(req.user!.id, req.params.id as string);
  if (!request) throw notFound("Request not found");
  res.json(request);
});
