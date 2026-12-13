# Traceability Matrix

Requirement → feature → sprint → acceptance criterion → planned test → actual test → result and commit.

| Requirement | Feature | Sprint | AC | Planned test | Actual test file / name | Result | Commit |
|---|---|---|---|---|---|---|---|
| FR-01 | F-01 | 1 | AC-01-1, AC-01-8 | T-01-04, T-01-11 | `server/tests/auth.int.test.ts` (POST /api/auth/login) | PASS (API + DB) | 6cd4f46 |
| FR-01 | F-01 | 1 | AC-01-2, AC-01-3 | T-01-05, T-01-06 | `server/tests/auth.int.test.ts` (POST /api/auth/login) | PASS (API + DB) | 6cd4f46 |
| FR-01 | F-01 | 1 | AC-01-5 | T-01-08 | `server/tests/auth.int.test.ts` (POST /api/auth/logout) | PASS (API + DB) | 6cd4f46 |
| FR-01 | F-01 | 1 | AC-01-9 | T-01-13, T-01-14, T-01-15 | `client/src/App.test.tsx` (App authentication) | PASS (component) | 597e88b |
| FR-01 | F-01 | 1 | AC-01-10 | T-01-12 | `server/tests/auth.int.test.ts` (seedDemoUsers) | PASS (API + DB) | 6cd4f46 |
| NFR-01 | F-01 | 1 | AC-01-4 | T-01-07 | `server/tests/auth.int.test.ts` (GET /api/auth/me) | PASS (API + DB) | 6cd4f46 |
| NFR-01 | F-01 | 1 | AC-01-6 | T-01-09 | `server/tests/auth.int.test.ts` (requireRole) | PASS (API + DB) | 6cd4f46 |
| NFR-02 | F-01 | 1 | AC-01-7 | T-01-01, T-01-02, T-01-10 | `server/tests/auth.test.ts`; `server/tests/auth.int.test.ts` (stored credentials) | PASS (unit, API + DB) | 6cd4f46 |
| – (D-05, D-06) | F-01 | 1 | – | T-01-03 | `server/tests/auth.test.ts` (session cookie options) | PASS (unit) | 6cd4f46 |
| FR-01 | F-01 | 1 | AC-01-11 | T-01-16 | `client/src/App.test.tsx` (App session edge cases, sign out fails) | PASS (component) | 2a54443 |
| FR-01 | F-01 | 1 | AC-01-12 | T-01-17 | `client/src/App.test.tsx` (App session edge cases, login 5xx) | PASS (component) | 2a54443 |
| NFR-01 | F-01 | 1 | AC-01-13 | T-01-18, T-01-19 | `client/src/App.test.tsx` (App session edge cases, 401) | PASS (component) | 2a54443 |
| NFR-01 | F-01 | 1 | AC-01-14 | T-01-20, T-01-21 | `server/tests/auth.int.test.ts` (session cleanup) | PASS (API + DB) | 31036a1 |
| FR-01 | F-01 | 1 | AC-01-2 | T-01-22 | `server/tests/auth.test.ts` (dummy hash for unknown emails) | PASS (unit) | 31036a1 |
| FR-05 | F-04 | 1 | AC-04-1 | T-04-04 | `server/tests/decisions.int.test.ts` (GET /api/reviews/queue) | PASS (API + DB) | 28cfccd |
| FR-06 | F-04 | 1 | AC-04-2, AC-04-3 | T-04-05, T-04-06 | `server/tests/decisions.int.test.ts` (approve / reject) | PASS (API + DB) | 28cfccd |
| FR-07 | F-04 | 1 | AC-04-2, AC-04-3 | T-04-05, T-04-06 | `server/tests/decisions.int.test.ts` (history row per decision) | PASS (API + DB) | 28cfccd |
| BR-01 | F-04 | 1 | AC-04-5 | T-04-08 | `server/tests/decisions.int.test.ts` (own request) | PASS (API + DB) | 28cfccd |
| BR-02 | F-04 | 1 | AC-04-8 | T-04-01, T-04-11 | `server/tests/decisions.test.ts` (nextStatus); `server/tests/decisions.int.test.ts` (409 cases) | PASS (unit, API + DB) | 28cfccd |
| BR-03 | F-04 | 1 | AC-04-4 | T-04-02, T-04-03, T-04-07 | `server/tests/decisions.test.ts` (validateDecision); `server/tests/decisions.int.test.ts` (400 cases) | PASS (unit, API + DB) | 28cfccd |
| BR-06 | F-04 | 1 | AC-04-8, AC-04-9 | T-04-11, T-04-12 | `server/tests/decisions.int.test.ts` (one decision row) | PASS (API + DB) | 28cfccd |
| BR-07 | F-04 | 1 | AC-04-9 | T-04-12 | `server/tests/decisions.int.test.ts` (simultaneous approvals, forced overlap) | PASS (API + DB) | 28cfccd |
| NFR-03 | F-04 | 1 | AC-04-6, AC-04-7 | T-04-09, T-04-10 | `server/tests/decisions.int.test.ts` (404 / 403 / 401) | PASS (API + DB) | 28cfccd |
| NFR-03, D-13 | F-04 | 1 | AC-04-6 | T-04-23 | `server/tests/decisions.int.test.ts` (unassigned reviewer, approve and reject, same and other department; Lab 6 controlled defect exercise) | FAIL on defect `db65815`; PASS after the fix | 9715c6e |
| BR-08 (CR-01 #45) | F-04 | 1 (changed, Lab 7) | AC-04-13 | T-04-24, T-04-25, T-04-26 | `server/tests/decisions.test.ts` (requiresApproveComment), `server/tests/decisions.int.test.ts` (20,000.01 / 20,000.00) | T-04-25 FAIL on `b72d0cc` (RED); PASS on `782d2ab` (API + DB, unit) | 782d2ab |
| BR-08, D-13 | F-04 | 1 (changed, Lab 7) | AC-04-14 | T-04-27 | `server/tests/decisions.int.test.ts` (404 / 403 / 409 first) | PASS before and after (guard) | 782d2ab |
| BR-08, FR-06 | F-04 | 1 (changed, Lab 7) | AC-04-15, AC-04-2 | T-04-28, T-04-29 | `client/src/requests/RequestDetailPage.decision.test.tsx` (high-value hint and check; 20,000.00) | T-04-28 FAIL on `b72d0cc` (RED); PASS on `782d2ab`; T-04-29 PASS before and after | 782d2ab |
| FR-06 | F-04 | 1 | AC-04-2, AC-04-3 | T-04-13 | No automated test; checked by hand with `curl` on the merge of #14 and #15 (PR #15 review) | PASS (manual) | 805d217 |
| FR-05 | F-04 | 1 | AC-04-10 | T-04-14, T-04-15 | `client/src/reviews/ReviewQueuePage.test.tsx` | PASS (component) | 4d629e9 |
| FR-05 | F-04 | 1 | AC-04-10 | T-04-16 | `client/src/App.test.tsx` (Review queue link by role) | PASS (component) | 4d629e9 |
| FR-06 | F-04 | 1 | AC-04-11 | T-04-17, T-04-18, T-04-22 | `client/src/requests/RequestDetailPage.decision.test.tsx` (who sees the section, reason checks, 400) | PASS (component) | 4d629e9 |
| FR-06, FR-07 | F-04 | 1 | AC-04-12 | T-04-19, T-04-20, T-04-21 | `client/src/requests/RequestDetailPage.decision.test.tsx` (approve, reject, 409 reload) | PASS (component) | 4d629e9 |
| BR-04 | F-02 | 1 | AC-02-2 | T-02-01, T-02-02 | `server/tests/request-validation.test.ts` (amount cases) | PASS (unit) | eb53ec6 |
| BR-04 | F-02 | 1 | AC-02-2 | T-02-09 | `server/tests/requests.int.test.ts` (POST /api/requests, 400 cases) | PASS (API + DB) | eb53ec6 |
| BR-04 | F-02 | 1 | AC-02-2 | T-02-18 | `server/tests/requests.int.test.ts` (Request table constraints) | PASS (DB) | eb53ec6 |
| FR-02 | F-02 | 1 | AC-02-3, AC-02-8 | T-02-03, T-02-04 | `server/tests/request-validation.test.ts` (text, category, body cases) | PASS (unit) | eb53ec6 |
| FR-02 | F-02 | 1 | AC-02-1, AC-02-8 | T-02-08, T-02-14 | `server/tests/requests.int.test.ts` (POST /api/requests) | PASS (API + DB) | eb53ec6 |
| FR-02 | F-02 | 1 | AC-02-9 | T-02-16, T-02-17, T-02-19, T-02-21 | `client/src/requests/NewRequestPage.test.tsx` | PASS (component) | fd315d7 |
| FR-03 | F-02 | 1 | AC-02-5, AC-02-6, AC-02-7 | T-02-05, T-02-06, T-02-07 | `server/tests/assign-reviewer.test.ts` | PASS (unit) | eb53ec6 |
| FR-03 | F-02 | 1 | AC-02-5, AC-02-6, AC-02-7 | T-02-11, T-02-12, T-02-13 | `server/tests/requests.int.test.ts` (POST /api/requests) | PASS (API + DB) | eb53ec6 |
| FR-03 | F-02 | 1 | AC-02-5 | T-02-18 | `server/tests/requests.int.test.ts` (Request table constraints) | PASS (DB) | eb53ec6 |
| FR-03 | F-02 | 1 | AC-02-6 | T-02-20 | `server/tests/requests.int.test.ts` (seedDemoRequests) | PASS (API + DB) | eb53ec6 |
| FR-07 | F-02 | 1 | AC-02-1 | T-02-08, T-02-15 | `server/tests/requests.int.test.ts` (POST /api/requests) | PASS (API + DB) | eb53ec6 |
| BR-06 | F-02 | 1 | AC-02-1 | T-02-08 | `server/tests/requests.int.test.ts` (POST /api/requests) | PASS (API + DB) | eb53ec6 |
| NFR-01 | F-02 | 1 | AC-02-4 | T-02-10 | `server/tests/requests.int.test.ts` (POST /api/requests) | PASS (API + DB) | eb53ec6 |
| FR-04 | F-03 | 1 | AC-03-1, AC-03-2 | T-03-01, T-03-02 | `server/tests/my-requests.int.test.ts` (GET /api/requests/mine) | PASS (API + DB) | f4b33ba |
| FR-04 | F-03 | 1 | AC-03-1, AC-03-2, AC-03-7 | T-03-09, T-03-10, T-03-11, T-03-14 | `client/src/requests/MyRequestsPage.test.tsx`; `client/src/App.test.tsx` (opens My requests) | PASS (component) | 0fbf79f |
| FR-04 | F-03 | 1 | AC-03-3 | T-03-03, T-03-04 | `server/tests/my-requests.int.test.ts` (GET /api/requests/:id) | PASS (API + DB) | f4b33ba |
| FR-04 | F-03 | 1 | AC-03-3, AC-03-4, AC-03-5, AC-03-7 | T-03-12, T-03-13, T-03-15 | `client/src/requests/RequestDetailPage.test.tsx`; `client/src/requests/NewRequestPage.test.tsx` (View request link) | PASS (component) | 0fbf79f |
| FR-07 | F-03 | 1 | AC-03-5 | T-03-07 | `server/tests/my-requests.int.test.ts` (history oldest first) | PASS (API + DB) | f4b33ba |
| NFR-03 | F-03 | 1 | AC-03-4 | T-03-05, T-03-06 | `server/tests/my-requests.int.test.ts` (404 for others and unknown ids) | PASS (API + DB) | f4b33ba |
| NFR-01 | F-03 | 1 | AC-03-6 | T-03-08 | `server/tests/my-requests.int.test.ts` (without a session) | PASS (API + DB) | f4b33ba |
| FR-01..FR-07 | F-01..F-04 | 1 | AC-01-1, AC-02-1, AC-03-3, AC-04-1, AC-04-2, AC-04-11 | E2E-01 | `e2e/tests/sprint1.spec.ts` (approve journey) | PASS (E2E) | ce29a4e |
| BR-03 | F-04 | 1 | AC-04-3, AC-04-4, AC-04-11 | E2E-02 | `e2e/tests/sprint1.spec.ts` (reject journey) | PASS (E2E) | ce29a4e |
| NFR-03 | F-03, F-04 | 1 | AC-03-4, AC-04-7, AC-04-10 | E2E-03 | `e2e/tests/sprint1.spec.ts` (access restrictions) | PASS (E2E) | ce29a4e |
| FR-01 | F-01 | 1 | AC-01-5, AC-01-9 | E2E-04 | `e2e/tests/sprint1.spec.ts` (sign out) | PASS (E2E) | ce29a4e |
| FR-08 | F-05 | 2 | AC-05-1, AC-05-2 | T-05-02, T-05-03, T-05-04, T-05-16 | `server/tests/drafts.int.test.ts` | T-05-02..04 FAIL on `a79779d` (RED, CI 46249774099); PASS on `377afcb` (CI 46250296529); T-05-16 with the code, PASS on `377afcb` | 377afcb |
| FR-08, BR-05 | F-05 | 2 | AC-05-3, AC-05-4 | T-05-01, T-05-05, T-05-06, T-05-07 | `server/tests/drafts.test.ts`, `server/tests/drafts.int.test.ts` | T-05-05..07 FAIL on `a79779d` (RED, CI 46249774099); PASS on `377afcb` (CI 46250296529); T-05-01 (unit) with the code, PASS | 377afcb |
| NFR-03 | F-05 | 2 | AC-05-5, AC-05-7, AC-05-11 | T-05-08, T-05-11, T-05-15 | `server/tests/drafts.int.test.ts` | FAIL on `a79779d` (RED, CI 46249774099); PASS on `377afcb` (CI 46250296529) (T-05-08 planned as a guard, was red: see EV-F05-RED-server) | 377afcb |
| FR-03, FR-07, BR-07 | F-05 | 2 | AC-05-6, AC-05-8, AC-05-9 | T-05-09, T-05-10, T-05-12, T-05-13 | `server/tests/drafts.int.test.ts` | FAIL on `a79779d` (RED, CI 46249774099); PASS on `377afcb` (CI 46250296529) | 377afcb |
| FR-04, FR-08 | F-05 | 2 | AC-05-10, AC-05-12 | T-05-14, T-05-17..T-05-23 | `server/tests/drafts.int.test.ts`; `client/src/requests/NewRequestPage.test.tsx`, `RequestDetailPage.draft.test.tsx`, `EditRequestPage.test.tsx`, `MyRequestsPage.test.tsx` | T-05-14 FAIL on `a79779d` (RED, CI 46249774099); PASS on `377afcb` (CI 46250296529); T-05-17..23 10 FAIL on `a79779d` (RED, local), PASS on `377afcb` | 377afcb |
| FR-08, NFR-03 | F-05 | 2 | AC-05-1, AC-05-3, AC-05-5, AC-05-6, AC-05-12 | E2E-05 | `e2e/tests/sprint2.spec.ts` (draft journey) | PASS on `377afcb` (CI 46250296529, E2E 5/5) | 377afcb |
| FR-09, BR-03 | F-06 | 2 | AC-06-1, AC-06-2 | T-06-01, T-06-02, T-06-03, T-06-04 | `server/tests/decisions.test.ts`, `server/tests/return.int.test.ts` | T-06-03, T-06-04 FAIL on `644703e` (RED, CI 46255550225); PASS on `889e310` (CI 46255533788); T-06-01/02 (unit) with the code, PASS | 889e310 |
| NFR-03, BR-01, BR-02, BR-07 | F-06 | 2 | AC-06-3, AC-06-4, AC-06-5, AC-06-8 | T-06-05, T-06-06, T-06-07, T-06-08, T-06-11 | `server/tests/return.int.test.ts` | FAIL on `644703e` (RED, CI 46255550225); PASS on `889e310` (CI 46255533788) (T-06-05 and T-06-06 red, not guards: see EV-F06-RED-server) | 889e310 |
| FR-09, BR-05, FR-07 | F-06 | 2 | AC-06-6, AC-06-7, AC-06-9 | T-06-09, T-06-10, T-06-12 | `server/tests/return.int.test.ts` | FAIL on `644703e` (RED, CI 46255550225); PASS on `889e310` (CI 46255533788) | 889e310 |
| BR-08 (CR-01) | F-06 | 2 | AC-06-10 | T-06-13 | `server/tests/return.int.test.ts` | FAIL on `644703e` (RED, CI 46255550225); PASS on `889e310` (CI 46255533788) | 889e310 |
| BR-08, D-02, D-44 | F-04, F-07 | 3 (v5, #72) | AC-04-16 | T-04-30, T-04-31 | `server/tests/my-requests.int.test.ts`, `client/src/requests/RequestDetailPage.decision.test.tsx` | T-04-30 FAIL on `81eaab7` (undefined), T-04-31 FAIL on `81eaab7` (client used 20,000); both PASS on `b2761d6`; server 297/297, client 85/85, E2E 6/6 | b2761d6 |
| FR-09, FR-07 | F-06 | 2 | AC-06-1, AC-06-7, AC-06-9, AC-06-11 | E2E-06 | `e2e/tests/sprint2.spec.ts` (return journey) | PASS on `889e310` (CI 46255533788, E2E 6/6) | 889e310 |
| FR-09 | F-06 | 2 | AC-06-11 | T-06-14..T-06-18 | `client/src/requests/RequestDetailPage.decision.test.tsx` (T-06-14, T-06-15), `RequestDetailPage.draft.test.tsx` (T-06-16, T-06-17), `EditRequestPage.test.tsx` (T-06-18) | 7 FAIL on `644703e` (RED, local); PASS on `889e310` (CI 46255533788) | 889e310 |
| FR-11 | F-08 | 2 | AC-08-1..AC-08-5 | T-08-01..T-08-06 | `server/tests/filters.test.ts` (parseRequestFilters), `server/tests/filters.int.test.ts` (/mine with filters) | T-08-02..06 FAIL on `c4b5edd` (RED, CI 46153824500); PASS on `14ad815` (unit, API + DB) | 14ad815 |
| FR-11, NFR-03 | F-08 | 2 | AC-08-6, AC-08-9 | T-08-07, T-08-10 | `server/tests/filters.int.test.ts` (never another user's request; 401 / 403) | PASS before and after (guard) | 14ad815 |
| FR-11, FR-05 | F-08 | 2 | AC-08-7 | T-08-08, T-08-09 | `server/tests/filters.int.test.ts` (/queue with filters) | FAIL on `c4b5edd` (RED); PASS on `14ad815` (API + DB) | 14ad815 |
| FR-11, FR-08 | F-08 | 2 | AC-08-8 | T-08-11 | `server/tests/filters.int.test.ts` (draft by status/category, never by date) | Added with F-05 (#63); PASS on `377afcb` (CI 46250296529) | 377afcb |
| FR-11 | F-08 | 2 | AC-08-10 | T-08-12..T-08-17 | `client/src/requests/MyRequestsPage.filters.test.tsx` (My requests and Review queue filters) | 6 FAIL on `c4b5edd` (RED); PASS on `14ad815` (component); F-03 empty text PASS before and after | 14ad815 |
| FR-11 | F-08 | 2 (v1.2, #73) | AC-08-11 | T-08-18 | `client/src/requests/format.test.ts` | 2 FAIL on `01257fa` (RED, UTC shown); PASS on `f0fdbdc` (unit); client 86/86 | f0fdbdc |
| FR-10 | F-07 | 2 | AC-07-1, AC-07-2 | T-07-01, T-07-03, T-07-04, T-07-05 | `server/tests/decisions.test.ts`, `server/tests/second-review.int.test.ts` | T-07-04, T-07-05 FAIL on `3419fde` (RED, CI 46256125276); T-07-03 PASS before and after (guard); PASS on `d62e602` (unit, API + DB) | d62e602 |
| FR-10, FR-05 | F-07 | 2 | AC-07-3, AC-07-4 | T-07-02, T-07-06, T-07-07 | `server/tests/decisions.test.ts`, `server/tests/second-review.int.test.ts` | T-07-06, T-07-07 FAIL on `3419fde` (RED); PASS on `d62e602` (unit, API + DB). T-07-02 (SECOND_REVIEW, RETURN) added as a guard in `322bc02` (#69, F-07 v1.2) | d62e602, 322bc02 |
| FR-10, BR-01, NFR-03 | F-07 | 2 | AC-07-5, AC-07-6 | T-07-08, T-07-09 | `server/tests/second-review.int.test.ts` | FAIL on `3419fde` (RED: 409 / 200 instead of 403 / 409); PASS on `d62e602` (API + DB). T-07-08 stage-2 return → 409 added as a guard in `322bc02` (#69, F-07 v1.2) | d62e602, 322bc02 |
| FR-10, BR-07, BR-08 | F-07 | 2 | AC-07-7, AC-07-8 | T-07-10, T-07-11 | `server/tests/second-review.int.test.ts` | FAIL on `3419fde` (RED: 404); PASS on `d62e602` (API + DB) | d62e602 |
| FR-10 | F-07 | 2 | AC-07-9, AC-07-6 | T-07-12..T-07-15 | `client/src/requests/RequestDetailPage.second.test.tsx`, `client/src/reviews/ReviewQueuePage.test.tsx` | 4 FAIL on `3419fde` (RED, missing note / text / Stage column); PASS on `d62e602` (component). T-07-15's 409 handling already worked; it failed on the note only. T-07-12 stage-2 hint (no "returning") added with its fix in `322bc02` (#69, F-07 v1.2) | d62e602, 322bc02 |
| FR-12 | F-09 | 3 | AC-09-1, AC-09-6, AC-09-7 | T-09-01, T-09-02, T-09-07 | `server/tests/summary.test.ts` (tally), `server/tests/summary.int.test.ts` | T-09-02, T-09-07 FAIL on `6bdc53f` (RED, CI 46167601316); PASS on `212a6a0` (unit, API + DB) | 212a6a0 |
| FR-12, NFR-03 | F-09 | 3 | AC-09-2, AC-09-3, AC-09-4 | T-09-03, T-09-04, T-09-05 | `server/tests/summary.int.test.ts` (own decisions, Bangkok days, 400) | FAIL on `6bdc53f` (RED); PASS on `212a6a0` (API + DB) | 212a6a0 |
| FR-12, NFR-01 | F-09 | 3 | AC-09-5 | T-09-06 | `server/tests/summary.int.test.ts` (401 / 403) | FAIL on `6bdc53f` (RED, 404 unknown route); PASS on `212a6a0` (API + DB) | 212a6a0 |
| FR-12 | F-09 | 3 | AC-09-8 | T-09-08..T-09-11 | `client/src/reviews/DecisionSummaryPage.test.tsx`, `client/src/App.test.tsx` (My decisions link) | 5 FAIL on `6bdc53f` (RED); PASS on `212a6a0` (component) | 212a6a0 |
| FR-10, BR-01, BR-08 | F-07 | 3 (#74) | AC-07-2, AC-07-3, AC-07-4, AC-07-5, AC-07-8, AC-07-9 | E2E-07 | `e2e/tests/sprint3.spec.ts` (two-stage journey) | PASS on `2f5f28d` (CI 49108889679, E2E 9/9); a guard on existing behavior, added after the v1.0.0 release, not in it | 2f5f28d |
| FR-11, NFR-03 | F-08 | 3 (#74) | AC-08-1, AC-08-2, AC-08-3 (one Bangkok day), AC-08-7, AC-08-8, AC-08-10 | E2E-08 | `e2e/tests/sprint3.spec.ts` (filter journey) | PASS on `2f5f28d` (CI 49108889679, E2E 9/9); guard, after v1.0.0 | 2f5f28d |
| FR-12, NFR-03 | F-09 | 3 (#74) | AC-09-1, AC-09-5, AC-09-6, AC-09-8 | E2E-09 | `e2e/tests/sprint3.spec.ts` (My decisions journey) | PASS on `2f5f28d` (CI 49108889679, E2E 9/9); guard, after v1.0.0 | 2f5f28d |
| NFR-04 | – (platform) | 1 (Lab 5) | – | Lab 5 C-05; release persistence check | `docs/labs/lab-05/deployment.md` (C-05: data kept after a new revision); Deliverable 2 release check (a request created before the v0.4.0 deploy is still readable after it) | PASS (Lab 5, manual); v0.4.0 check recorded in the Deliverable 2 report | – |

Do not mark a row PASS until the test has run on the stated commit.
