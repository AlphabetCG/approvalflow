# Lab 7 report: CR-01, a bounded change to a Sprint 1 rule

**Team:** TH-005_P5 (ApprovalFlow) · Naphat Utabuawong (Member A, owner of CR-01), Nantakorn Pinsupaporn (Member B, reviewer)
**Issue:** #45 (change request), #54 (this report) · **Version:** draft for the PDF, 2026-11-29

> Source for the PDF. Every number below links to the GitHub object it comes from. Items marked **_fill in_** must be completed by the team before export; they are facts this draft cannot know.

## Contents and evidence IDs

| Part | Section | Evidence |
|---|---|---|
| A | 1. Change request and approval | EV-L7-00, #45 |
| A | 2. Impact analysis and contract revision | `change-impact.md`, #46 |
| B | 3. RED → GREEN | EV-L7-RED-server-ci_b72d0cc, EV-L7-RED-client_b72d0cc, EV-L7-GREEN-ci_782d2ab, EV-L7-GREEN-client_782d2ab |
| B | 4. Review, release, deploy, post-deploy checks | #47, #57, Deploy run 46140557022, EV-L7-PD-* |
| C | 5. Metrics | M-1..M-5 |
| D | 6. Readiness, technical debt, retrospective, contributions, AI use | – |

## Part A

### 1. Change request

| Field | Value |
|---|---|
| ID | CR-01, issue [#45](https://github.com/AlphabetCG/approvalflow/issues/45), opened 27 Nov 2026 15:28 UTC |
| Request | Approving a request **above 20,000.00 THB** requires a comment of **10–1000 characters** after trimming. At or below 20,000.00 the comment stays optional. |
| Type | Adaptive maintenance: the Sprint 1 rule was correct for its specification; the requirement changed. |
| Approval | The instructor announced that TA approval is not needed for the Lab 7 change request; the team chose CR-01. **EV-L7-00:** _fill in (screenshot or quote of the announcement, with its date)_ |

### 2. Impact analysis and contract revision (before any code)

Full analysis: [`docs/labs/lab-07/change-impact.md`](change-impact.md). Contract PR [#46](https://github.com/AlphabetCG/approvalflow/pull/46), approved by Nantakorn at 15:49 UTC, **8 minutes before the first test commit** (RED CI started 15:57 UTC).

| | Old (Sprint 1, `v0.2.0`) | New (F-04 v4) |
|---|---|---|
| SRS | D-14: approve comment optional, ≤ 1000 | BR-08 added; D-14 revised; D-17 (check after 404/403/409) |
| F-04 contract | Check order rows 1–7; AC-04-2 "approve without comment" | Row 7 = BR-08, race → row 8; AC-04-2 limited to ≤ 20,000.00; AC-04-13..15; T-04-24..29 |
| Code modules | – | `decision-validation.ts`, `decide.ts`, `DecisionSection.tsx`, `RequestDetailPage.tsx` |
| Not affected | – | schema (no migration), System-Level SDS, F-02/F-03, seed, E2E data |

Key design point: the rule needs the stored amount, so it runs **after** the access checks. A 400 before the 404 would tell an outsider that a request is above 20,000 (the same bug class as DEF-EX-01 in Lab 6). T-04-27 guards that order.

_PDF: paste the old and new F-04 rows (check order table, AC-04-2, AC-04-13..15) as two short excerpts._

## Part B

### 3. RED → GREEN

| Step | Commit | CI run | Result |
|---|---|---|---|
| Contract v4.1 (red vs guard note) | `02e5422` | – | – |
| **RED** (tests only, pre-change code) | `b72d0cc` | [46029422189](https://github.com/AlphabetCG/approvalflow/actions/runs/46029422189) | server **3 failed / 181 passed** (T-04-25: `expected 200 to be 400`); client T-04-28 failed locally (no hint). Failures are missing behavior, not compile errors. |
| **GREEN** | `782d2ab` | [46029669635](https://github.com/AlphabetCG/approvalflow/actions/runs/46029669635) | server **188/188**, client **51/51**, E2E **4/4**, 0 skipped |
| Guards (pass before and after) | – | both runs | T-04-26 (20,000.00 approves without a comment), T-04-27 (404/403/409 first), T-04-29 (UI at 20,000.00) |

Regression suite: the full `test-and-docker` job (all server unit + API/DB tests, client component tests, E2E-01..04, Docker build).

### 4. Review, release, deploy

| Stage | Reference |
|---|---|
| Implementation PR | [#47](https://github.com/AlphabetCG/approvalflow/pull/47), reviewed and approved by Nantakorn 27 Nov 16:14 UTC |
| Release PR | [#57](https://github.com/AlphabetCG/approvalflow/pull/57) `staging` → `main`, approved 28 Nov 11:19 UTC, merge `712ffa6`, tag **`v0.3.0`** |
| Deploy | Deploy demo run [46140557022](https://github.com/AlphabetCG/approvalflow/actions/runs/46140557022), 11:34:55 → 11:39:09 UTC, success |
| Revision | `approvalflow-00008-5xb`, 100 % traffic; Artifact Registry digest `sha256:c03bc8bb36d3d4bb26371acd41bfeaba377f4857480cb6535334b8333627bfa1` |
| Smoke test | passed in the deploy run, incl. `/api/version` = `712ffa6…`, `revision` = `approvalflow-00008-5xb` |

**Version table**

| Stage | Version / commit / revision |
|---|---|
| Accepted Sprint 1 baseline | `v0.2.0` / `1cbd8b4` / `approvalflow-00006-8bp` |
| Pre-change code actually deployed | `v0.2.1` / `18438b3` / `approvalflow-00007-sbv` (DEF-EX-01 fix, Lab 6) |
| Contract | `36ea019` (#46), `02e5422` (v4.1) |
| RED | `b72d0cc` |
| GREEN | `782d2ab` |
| Release | `v0.3.0` / `712ffa6` / `approvalflow-00008-5xb` |

**Post-deploy checks** on the live service, with our own synthetic requests (not TH-001_P3's data):

| ID | Check | Expected | Result |
|---|---|---|---|
| EV-L7-PD-1 | Changed rule: assigned reviewer approves a 20,000.01 request with no comment | 400 BR-08 message, still `SUBMITTED` | _fill in_ |
| EV-L7-PD-2 | Changed rule: same request with a 10+ character comment | 200 `APPROVED` | _fill in_ |
| EV-L7-PD-3 | Boundary: a 20,000.00 request approved with no comment | 200 `APPROVED` | _fill in_ |
| EV-L7-PD-4 | Preserved Sprint 1 access: an unassigned reviewer approves a 20,000.01 request | 404 `Request not found` (D-13) | _fill in_ |
| EV-L7-PD-5 | Preserved Sprint 1 access: the requester approves their own request | 403 | _fill in_ |

## Part C

### 5. Metrics (all measured on 27–28 Nov 2026, UTC)

| ID | Metric | Value | Source |
|---|---|---|---|
| M-1 | Change lead time: CR opened → running in production | **20 h 11 min** (27 Nov 15:28 → 28 Nov 11:39) | #45 created; Deploy run 46140557022 end |
| M-2 | Contract review time: contract PR opened → approved | **18 min** (15:30:51 → 15:49:18); code started 8 min after approval | #46 |
| M-3 | Size of the production change | **4 files, +43 / −8 lines** of application code in `782d2ab` (+ 6 new tests: T-04-24..29) | `git show --stat 782d2ab` |
| M-4 | Test signal | RED 3 failed / 181 passed → GREEN 188/188 server, 51/51 client, 4/4 E2E; **0 regressions** | CI 46029422189, 46029669635 |
| M-5 | Delivery: CI time on the GREEN commit / deploy time / rollbacks | **2 min 12 s** / **4 min 14 s** / **0** | CI 46029669635, Deploy 46140557022 |

**Interpretation (≤ 100 words):** _draft, edit as a team._ The change was small (M-3) and the contract made it fast to review (M-2), so most of the 20-hour lead time (M-1) was waiting, not work: the change was on `staging` at 16:14 on 27 Nov and the release PR opened at 10:48 the next day (_fill in the reason_). RED produced exactly the expected failures and GREEN broke nothing (M-4), which is what lets a one-day maintenance change ship safely. The pipeline itself is not a bottleneck (M-5). The risk we watched most was check order, not size: one misplaced line would have leaked amounts to outsiders.

## Part D

### 6. Readiness checklist (Sprint 1 scope after CR-01)

| Item | Status | Evidence |
|---|---|---|
| Requirement and decisions recorded (BR-08, D-14 revised, D-17) | ✓ | `docs/srs.md` |
| Contract reviewed before code | ✓ | #46 approved 15:49, RED 15:57 |
| RED on pre-change code, GREEN after, guards stable | ✓ | §3 |
| Full regression green, 0 skipped | ✓ | CI 46029669635 |
| Peer review of code and release | ✓ | #47, #57 |
| Traceability updated (AC-04-13..15 → T-04-24..29 → PASS with commit) | ✓ | `docs/traceability.md` |
| Released on `main`, tagged, deployed | ✓ | `v0.3.0`, `00008-5xb` |
| Running version visible | ✓ | `/api/version`, footer |
| Rollback path known | ✓ | previous revision `approvalflow-00007-sbv`; smoke test supports `ROLLBACK=true` |
| Post-deploy checks of the changed rule and a preserved access path | _fill in_ | EV-L7-PD-1..5 |
| UAT partner informed | _fill in_ | IG message to TH-001_P3 |

**Technical debt carried forward**

| Item | Why it matters | Plan |
|---|---|---|
| 20,000 limit and its message are defined twice (server `decision-validation.ts`, client `DecisionSection.tsx`) | A future change could update one side only; F-07 added a second limit (50,000) with the same pattern | One shared constant or an API field (Sprint 3) |
| T-04-26 title is imprecise for the 20,000.00 case (from the #47 review) | Readability of the evidence | Rename in Sprint 3 |
| Footer has no padding (Lab 6) | Cosmetic | Sprint 3 |
| Dates shown in the browser time zone, filters use Bangkok days (F-08) | Confusing outside UTC+7 | `timeZone: "Asia/Bangkok"` in `format.ts` |

**Retrospective** _(draft answers; each member should edit them in their own words)_

1. *What went well?* The contract-first step made the review short and caught the check-order risk before code. RED/GREEN evidence was cheap to collect because CI already runs everything.
2. *What was hard or went wrong?* Running the integration tests locally failed (Docker Desktop), so RED for the server had to be run in CI on a branch. The digest shown by Artifact Registry and by Cloud Run differ (index vs manifest), which cost time to explain.
3. *What will we do differently?* Put shared limits in one place from the start, and keep a ready script for post-deploy checks so they are run and recorded right after the deploy.

**Contributions**

| Member | Work |
|---|---|
| Naphat | CR-01 issue, impact analysis, contract F-04 v4/v4.1, RED/GREEN, release PR, deploy and tag, this report |
| Nantakorn | Review of #46, #47 and #57 (incl. the non-blocking notes in the debt table), _fill in other work_ |

**AI use:** Claude Code drafted the impact analysis, the contract revision, the tests and this report; every item was reviewed by the other member in the PRs above. Log: `docs/ai-use.md`.
