# Software Requirements Specification: ApprovalFlow

> Version for Deliverable 2 (2026-11-29): Sprint 1 and Sprint 2 implemented, F-09 (Sprint 3) implemented early. Every decision in Section 7 was accepted in the review of the contract that proposed it. Changes since Deliverable 1: BR-08 (CR-01, Lab 7), D-02 and D-17..D-42.

## 1. Stakeholder problem and context

A university department needs controlled approval of expense reimbursement requests. Staff submit requests; assigned reviewers approve, reject, or return them with recorded reasons. Today this is done by email and the history is lost.

## 2. Actors

| Actor | Responsibilities |
|---|---|
| Requester | Submits requests and tracks their own requests. |
| Reviewer | Decides on requests assigned to them. May also submit their own requests. |
| Admin (not in this release) | Would manage users and reviewer assignment. Not built in Sprints 1–2: users come from the seed (D-09), reviewers are assigned by D-01 / D-35. Kept as a Sprint 3 stretch item, see `docs/sprints/plan.md`. |

## 3. Scope and exclusions

In scope: request submission, assignment, review decisions, state history, filtering, decision summaries.
Excluded: real payments, email notifications, self-registration, password recovery, multiple roles per account.

## 4. Functional requirements

| ID | Requirement | Sprint |
|---|---|---|
| FR-01 | A user can log in, log out, and see their current identity. | 1 |
| FR-02 | A requester can submit a request (title, category, amount, description). | 1 |
| FR-03 | The system assigns a reviewer to each submitted request. | 1 |
| FR-04 | A requester can list their own requests and see each status. | 1 |
| FR-05 | A reviewer can list requests assigned to them. | 1 |
| FR-06 | A reviewer can approve or reject an assigned request. | 1 |
| FR-07 | Every state change is recorded in the request history. | 1 |
| FR-08 | A requester can save a draft and edit it before submitting. | 2 |
| FR-09 | A reviewer can return a request for changes; the requester can resubmit. | 2 |
| FR-10 | Requests above a threshold need a second approval stage. | 2 |
| FR-11 | Users can filter requests by status, category, and date. | 2 |
| FR-12 | Reviewers can see a summary of decisions. | 3 |

## 5. Business rules

| ID | Rule | Sprint |
|---|---|---|
| BR-01 | Nobody can approve or reject their own request. | 1 |
| BR-02 | Only allowed state transitions succeed; any other transition is rejected (409). | 1 |
| BR-03 | Reject and return require a reason of at least 10 characters. | 1 |
| BR-04 | Amount must be greater than 0 and at most 100,000 THB. | 1 |
| BR-05 | A request can be edited only in DRAFT or RETURNED. | 2 |
| BR-06 | History entries are append-only. | 1 |
| BR-07 | If two decisions arrive at the same time, only one is stored. | 1 |
| BR-08 | Approving a request above 20,000.00 THB requires a comment of 10–1000 characters after trimming; at or below 20,000.00 the approve comment stays optional. Added by change request CR-01 (#45, Lab 7, 2026-11-27); before CR-01 the comment was optional for every amount. | 1 (changed) |

## 6. Non-functional requirements

| ID | Requirement | Verification | Sprint |
|---|---|---|---|
| NFR-01 | Unauthenticated requests to protected endpoints return 401 with no private data. | API test | 1 |
| NFR-02 | Passwords are stored only as bcrypt hashes. | Unit test + DB inspection | 1 |
| NFR-03 | A user cannot read or act on another user's request unless assigned (403/404). | API test | 1 |
| NFR-04 | Data survives an application restart and redeploy. | Lab 5 check C-05 | 1 (Lab 5) |

## 7. Assumptions, decisions, and open questions

| ID | Item | Status |
|---|---|---|
| D-01 | Reviewer assignment: round-robin among reviewers in the requester's department, never the requester; 409 if nobody is eligible (see F-02) | Accepted (PR #10 review, 2026-11-06) |
| D-02 | Second-stage threshold: a request above 50,000.00 THB needs two approvals; at or below, one approval is final (see F-07) | Accepted (team discussion 2026-11-28; F-07 contract, PR #60 review, 2026-11-28) |
| D-03 | Request categories: TRAVEL, SUPPLIES, EQUIPMENT, TRAINING, OTHER (see F-02) | Accepted (PR #10 review, 2026-11-06) |
| D-04 | Title (1–200 characters) and description (1–2000 characters) are both required (see F-02) | Accepted (PR #10 review, 2026-11-06) |
| D-05 | Server-side sessions in the database with an HttpOnly cookie, no JWT (see F-01) | Accepted (PR #11 review, 2026-11-11) |
| D-06 | Sessions last 8 hours from login, configurable with `SESSION_TTL_HOURS` (see F-01) | Accepted (PR #11 review, 2026-11-11) |
| D-07 | Emails are case-insensitive, stored in lower case (see F-01) | Accepted (PR #11 review, 2026-11-11) |
| D-08 | User ids are cuid strings (see F-01) | Accepted (PR #11 review, 2026-11-11) |
| D-09 | Sprint 1 roles are REQUESTER and REVIEWER; ADMIN comes in Sprint 2 (see F-01). **Revised 2026-11-29:** ADMIN was not built in Sprint 2 (no FR needs it; users come from the seed); it is a Sprint 3 stretch item | Accepted (PR #11 review, 2026-11-11); revised for Deliverable 2 |
| D-10 | A request is readable only by its requester and its assigned reviewer; anyone else gets 404, same as an unknown id (see F-03) | Accepted (PR #14 review, 2026-11-12) |
| D-11 | "My requests" lists only the requests the user created (submitted ones and, from F-05, drafts); order revised by D-23 (see F-03, F-05) | Accepted (PR #14 review, 2026-11-12); text revised 2026-11-27 (F-05 v2, PR #56 review: "submitted" → "created") |
| D-12 | No paging in Sprint 1; the list is wrapped in `{ "requests": [...] }` so paging can be added in F-08 (see F-03) | Accepted (PR #14 review, 2026-11-12) |
| D-13 | Only the assigned reviewer decides; others get 404 like D-10, and a requester deciding on their own request gets 403 (see F-04) | Accepted (PR #15 review, 2026-11-13) |
| D-14 | Reject needs a reason of 10–1000 characters; approve takes an optional comment up to 1000 (see F-04). **Revised by D-17** for approvals above 20,000.00 THB | Accepted (PR #15 review, 2026-11-13); revised 2026-11-27 (CR-01, #45) |
| D-15 | Review queue: assigned SUBMITTED requests, oldest first, no paging in Sprint 1 (see F-04) | Accepted (PR #15 review, 2026-11-13) |
| D-16 | Decisions are final in Sprint 1; return for changes is F-06 in Sprint 2 (see F-04) | Accepted (PR #15 review, 2026-11-13) |
| D-17 | BR-08: an approval above 20,000.00 THB needs a comment of 10–1000 characters; checked after the access and state checks, so outsiders still get 404 and decided requests 409 (see F-04 v4) | Accepted (CR-01 contract, PR #46 review, 2026-11-27) |
| D-18 | A draft is validated with the same rules as a submit (F-02); no half-filled drafts; submit does not re-validate the stored fields (see F-05) | Accepted (F-05 contract, PR #56 review, 2026-11-28) |
| D-19 | A draft has no reviewer and no `submittedAt`; the reviewer is assigned (D-01) when it is submitted (see F-05) | Accepted (F-05 contract, PR #56 review, 2026-11-28) |
| D-20 | Drafts use `POST /api/requests/drafts`, `PATCH /api/requests/:id` (full body, only in DRAFT; F-06 adds RETURNED) and `POST /api/requests/:id/submit` (see F-05) | Accepted (F-05 contract, PR #56 review, 2026-11-28) |
| D-21 | Only the requester reads, edits or submits a draft; anyone else gets 404 like D-10 (see F-05) | Accepted (F-05 contract, PR #56 review, 2026-11-28) |
| D-22 | History: `CREATE_DRAFT` (null → DRAFT) and `SUBMIT` (DRAFT → SUBMITTED); editing a draft writes no row (see F-05) | Accepted (F-05 contract, PR #56 review, 2026-11-28) |
| D-23 | My requests lists drafts first (newest created first), then the rest by `submittedAt`, with an explicit NULLS FIRST query; revises D-11 (see F-05) | Accepted (F-05 contract, PR #56 review, 2026-11-28) |
| D-24 | Filters are query parameters on `/api/requests/mine` (status, category, from, to) and `/api/reviews/queue` (category, from, to); no parameters = the unfiltered list (see F-08) | Accepted (F-08 contract, PR #58 review, 2026-11-28) |
| D-25 | `status` is one `RequestStatus` value read from the Prisma enum, `category` one D-03 value; exact upper case; `status` on the queue is a 400 (see F-08) | Accepted (F-08 contract, PR #58 review, 2026-11-28) |
| D-26 | `from`/`to` are inclusive calendar dates in Asia/Bangkok (UTC+7) on `submittedAt`; `from` after `to` is a 400 (see F-08) | Accepted (F-08 contract, PR #58 review, 2026-11-28) |
| D-27 | A request without `submittedAt` (F-05 draft) never matches a date filter (see F-08) | Accepted (F-08 contract, PR #58 review, 2026-11-28) |
| D-28 | Bad filter values give 400 with per-field `details`; empty value = no filter; a repeated parameter is a 400; unknown parameters are ignored (see F-08) | Accepted (F-08 contract, PR #58 review, 2026-11-28) |
| D-29 | Return is a reviewer decision through `decide()`: `POST /api/requests/:id/return`, reason 10–1000 (BR-03), F-04 check order 1–8 (see F-06) | Accepted (F-06 contract, PR #62 review, 2026-11-29) |
| D-30 | A resubmitted request goes back to the same reviewer; no new round-robin pick (see F-06) | Accepted (F-06 contract, PR #62 review, 2026-11-29) |
| D-31 | Resubmit uses `POST /api/requests/:id/submit` from `RETURNED`; keeps reviewer and the original `submittedAt`; history `RESUBMIT` (see F-06) | Accepted (F-06 contract, PR #62 review, 2026-11-29) |
| D-32 | The requester edits a `RETURNED` request with the F-05 `PATCH`; no history row for edits (see F-06) | Accepted (F-06 contract, PR #62 review, 2026-11-29) |
| D-33 | `RETURNED` is not in the queue; the assigned reviewer can still read it; deciding on it gives 409 (see F-06) | Accepted (F-06 contract, PR #62 review, 2026-11-29) |
| D-34 | New status `SECOND_REVIEW`: a stage-1 approval above D-02 moves SUBMITTED → SECOND_REVIEW, the stage-2 approval → APPROVED; a reject at either stage → REJECTED (see F-07) | Accepted (F-07 contract, PR #60 review, 2026-11-28) |
| D-35 | `secondReviewerId` is set at the stage-1 approval by round-robin (D-01) among the department's reviewers, never the requester or the stage-1 reviewer; "last" = the second reviewer of the department's newest SUBMITTED → SECOND_REVIEW history row (see F-07 v1.1) | Accepted (F-07 contract, PR #60 review, 2026-11-28) |
| D-36 | No eligible second reviewer: the stage-1 approval is refused with 409 and nothing changes; reject still works (see F-07) | Accepted (F-07 contract, PR #60 review, 2026-11-28) |
| D-37 | Only the second reviewer acts in SECOND_REVIEW; the stage-1 reviewer gets 403; stage 2 has approve and reject only, return is 409 (see F-07) | Accepted (F-07 contract, PR #60 review, 2026-11-28) |
| D-38 | History reuses `APPROVE`/`REJECT` with the stage in the status columns; BR-08 applies at both stages (see F-07) | Accepted (F-07 contract, PR #60 review, 2026-11-28) |
| D-39 | `GET /api/reviews/summary` (REVIEWER only) summarizes the caller's own decisions; no parameter selects another reviewer (see F-09) | Accepted (F-09 contract, PR #60 review, 2026-11-28) |
| D-40 | A decision is a history row of the caller with action APPROVE, REJECT or (F-06) RETURN; each row counts once (see F-09) | Accepted (F-09 contract, PR #60 review, 2026-11-28) |
| D-41 | Summary `from`/`to` are inclusive Bangkok days on the decision time, with the F-08 date code (`parseDateRange`) and messages; other parameters such as `status`/`category` are ignored (see F-09 v1.1) | Accepted (F-09 contract, PR #60 review, 2026-11-28) |
| D-42 | Summary body: from, to, approved, rejected, returned, total, approvedAmount (Decimal sum as a 2-decimal string) (see F-09) | Accepted (F-09 contract, PR #60 review, 2026-11-28) |
| D-43 | All dates and times on screen are shown in Asia/Bangkok (UTC+7), independent of the browser's time zone, matching the Bangkok-day filters (D-26, D-41) (see F-08 v1.2) | Accepted (F-08 v1.2, PR #82 review, 2026-12-10) |
| D-44 | The approval limits (BR-08 20,000.00, D-02 50,000.00) are defined once on the server; the request detail returns them as `approvalLimits` and the client shows hints, messages and notes from those values (see F-04 v5) | Accepted (F-04 v5, PR #83 review, 2026-12-10) |
