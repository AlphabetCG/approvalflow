# System-Level Software Design Specification

> Version for Deliverable 2 (2026-11-29): matches the code on `staging` after F-05..F-09 (PRs #59–#65).

## 1. Architecture and stack

Modular monolith in one container:

- **UI:** React SPA (`client/`), built by Vite and served by the Express server in production.
- **API:** Express (`server/src/`), JSON over HTTP under `/api`. All business rules and permission checks run here.
- **Database:** PostgreSQL. Schema and migrations managed by Prisma (`server/prisma/`).

Why: same stack as Labs 1–4, and it matches the Lab 5 Starter Kit (one image on Cloud Run, Cloud SQL for PostgreSQL).

## 2. Data model

| Entity | Key fields | Constraints |
|---|---|---|
| User | id, email, passwordHash, role, department | email unique; role in (REQUESTER, REVIEWER); ADMIN not built (see SRS §2) |
| Session | id, userId, expiresAt | stored in the database, not in memory |
| Request | id, requesterId, reviewerId, secondReviewerId (F-07), title, category, amount, description, status, submittedAt, createdAt (F-05) | amount DECIMAL(12,2) > 0; reviewerId ≠ requesterId; F-05: reviewerId and submittedAt are NULL exactly when status = DRAFT; F-07: secondReviewerId (nullable) ≠ requesterId, ≠ reviewerId, set when status = SECOND_REVIEW |
| RequestHistory | id, requestId, actorId, fromStatus, toStatus, action, reason, createdAt | insert only |

```mermaid
erDiagram
  User ||--o{ Session : "has"
  User ||--o{ Request : "requests (requesterId)"
  User |o--o{ Request : "reviews stage 1 (reviewerId)"
  User |o--o{ Request : "reviews stage 2 (secondReviewerId)"
  User ||--o{ RequestHistory : "acts (actorId)"
  Request ||--|{ RequestHistory : "history"

  User {
    string id PK "cuid (D-08)"
    string email UK "lower case (D-07)"
    string name
    string passwordHash "bcrypt (NFR-02)"
    Role role "REQUESTER | REVIEWER"
    string department
    datetime createdAt
  }
  Session {
    string id PK "SHA-256 of the cookie token"
    string userId FK
    datetime expiresAt
    datetime createdAt
  }
  Request {
    string id PK
    string requesterId FK
    string reviewerId FK "NULL only for DRAFT"
    string secondReviewerId FK "set in SECOND_REVIEW (F-07)"
    string title "1-200"
    RequestCategory category "D-03"
    decimal amount "12,2; > 0 and <= 100000 (BR-04)"
    string description "1-2000"
    RequestStatus status
    datetime submittedAt "NULL only for DRAFT"
    datetime createdAt
  }
  RequestHistory {
    string id PK
    string requestId FK
    string actorId FK
    HistoryAction action
    RequestStatus fromStatus "NULL for the first row"
    RequestStatus toStatus
    string reason "reject / return / approve comment"
    datetime createdAt
  }
```

Enums: `RequestStatus` = `SUBMITTED`, `APPROVED`, `REJECTED`, `DRAFT` (F-05), `RETURNED` (F-06), `SECOND_REVIEW` (F-07). `HistoryAction` = `SUBMIT`, `APPROVE`, `REJECT`, `CREATE_DRAFT` (F-05), `RETURN`, `RESUBMIT` (F-06).

CHECK constraints added by hand (Prisma cannot express them): `Request_amount_range`, `Request_reviewer_not_requester` (F-02), `Request_status_reviewer_submitted` (F-05), `Request_second_reviewer_distinct`, `Request_second_review_has_reviewer` (F-07). Indexes: `Request(reviewerId, status)`, `Request(requesterId)`, `Request(secondReviewerId, status)`, `RequestHistory(requestId, createdAt)`.

## 3. State machine

```mermaid
stateDiagram-v2
  [*] --> DRAFT: create draft (F-05)
  [*] --> SUBMITTED: submit (F-02)
  DRAFT --> DRAFT: edit
  DRAFT --> SUBMITTED: submit, reviewer assigned (D-19)
  SUBMITTED --> APPROVED: approve, amount <= 50,000
  SUBMITTED --> SECOND_REVIEW: approve, amount > 50,000 (D-02)
  SUBMITTED --> REJECTED: reject (reason)
  SUBMITTED --> RETURNED: return (reason, F-06)
  RETURNED --> RETURNED: edit
  RETURNED --> SUBMITTED: resubmit, same reviewer (D-30)
  SECOND_REVIEW --> APPROVED: approve (second reviewer)
  SECOND_REVIEW --> REJECTED: reject (second reviewer)
  APPROVED --> [*]
  REJECTED --> [*]
```

| From | Action | To | Who | History row |
|---|---|---|---|---|
| – | submit (F-02) | SUBMITTED | requester | `SUBMIT` |
| – | create draft (F-05) | DRAFT | requester | `CREATE_DRAFT` |
| DRAFT | edit (D-22) | DRAFT | requester | none |
| DRAFT | submit (reviewer assigned now, D-19) | SUBMITTED | requester | `SUBMIT` |
| SUBMITTED | approve, amount ≤ 50,000.00 | APPROVED | assigned reviewer, not the requester | `APPROVE` |
| SUBMITTED | approve, amount > 50,000.00 (D-02), a second reviewer exists | SECOND_REVIEW (second reviewer set, D-35) | assigned reviewer | `APPROVE` |
| SUBMITTED | reject (reason 10–1000) | REJECTED | assigned reviewer | `REJECT` |
| SUBMITTED | return (reason 10–1000, D-29) | RETURNED | assigned reviewer | `RETURN` |
| RETURNED | edit (D-32) | RETURNED | requester | none |
| RETURNED | resubmit (same reviewer and `submittedAt`, D-30/D-31) | SUBMITTED | requester | `RESUBMIT` |
| SECOND_REVIEW | approve | APPROVED | second reviewer only (D-37) | `APPROVE` |
| SECOND_REVIEW | reject (reason) | REJECTED | second reviewer only (D-37) | `REJECT` |

Any other transition returns 409. Approvals above 20,000.00 THB need a comment at every stage (BR-08). Decisions use a conditional update, so of two simultaneous decisions only one is stored (BR-07).

## 4. Role / permission matrix

| Operation | Requester | Reviewer |
|---|---|---|
| Submit request | ✓ | ✓ |
| View own requests | ✓ | ✓ |
| View assigned requests (stage 1, stage 2, returned) | – | ✓ (assigned or second reviewer only) |
| Approve / reject / return (F-06) | – | ✓ (assigned, not own) |
| Save, edit, submit own draft (F-05); edit and resubmit own returned request (F-06) | ✓ | ✓ |
| Second-stage approve / reject (F-07) | – | ✓ (second reviewer only) |
| Own decision summary (F-09) | – | ✓ (own decisions only) |

Hiding a button in the UI is not authorization; every rule above is enforced in the API.

## 5. API conventions

- JSON request/response; errors as `{ "error": "CODE", "message": "..." }`.
- 400 validation, 401 not signed in, 403 forbidden role, 404 not found or not yours, 409 invalid transition.
- `/api/health` (liveness) and `/api/ready` (database check) are public.
- List filters (F-08) are optional query parameters on the existing list endpoints; they are AND-ed with the endpoint's access condition, so they can only narrow a list. Dates in filters are Asia/Bangkok calendar days. Bad values give 400 with per-field `details`.

## 6. Authentication

Details and tests: [F-01 contract](sprints/sprint-1/F-01.md).

- **Passwords:** bcrypt, cost 12 (`server/src/auth/password.ts`). A failed login compares against a dummy hash when the email is unknown, so the 401 and its timing do not reveal which accounts exist.
- **Sessions:** stored in the `Session` table, so they survive a redeploy and work across Cloud Run instances. The cookie `af_session` holds 32 random bytes; the table holds only their SHA-256 hash.
- **Cookie:** `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production. `SameSite=Lax` plus JSON-only endpoints is the CSRF protection for Sprint 1.
- **Expiry:** 8 hours after login, not extended by activity (`SESSION_TTL_HOURS`). An expired session is rejected and deleted when it is next used.
- **Current user:** `loadSessionUser` runs on every `/api` request and sets `req.user`. `GET /api/auth/me` returns it.
- **Logout:** deletes the session row and clears the cookie. Idempotent (204 even without a session).
- **Enforcement:** routes use `requireAuth` (401) and `requireRole(...)` (403) from `server/src/auth/middleware.ts`. Record ownership checks (own request, assigned reviewer) are done in each feature's handler.

## 7. Configuration and deployment plan

All settings come from environment variables (see `server/.env.example`). Lab 5 plan: Docker image in Artifact Registry, Cloud Run service, Cloud SQL for PostgreSQL, secrets in Secret Manager, GitHub Actions with Workload Identity Federation.
