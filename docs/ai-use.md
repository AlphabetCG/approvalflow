# AI-Use Declaration

| Date | Tool | Task assisted | Checked by |
|---|---|---|---|
| 2026-11-04 | Claude Code | Repository scaffold (server/client skeleton, health/ready endpoints, doc templates) and draft SRS/SDS proposal | Naphat (direct commit `f0c8fdf`, no PR review) |
| 2026-11-06 | Claude Code | F-02 contract draft, validation and reviewer-assignment logic with unit tests | Naphat (PR #10) |
| 2026-11-11 | Claude Code | F-01 contract draft, server auth (sessions, middleware, seed), client login/logout, tests | Nantakorn (PR #11 review comments; fixes in #13) |
| 2026-11-11 | Claude Code | F-02 migration, POST /api/requests, sample-request seed, New request form, tests | Naphat (PR #12) |
| 2026-11-12 | Claude Code | F-02 review fix: lock form fields while submitting, test T-02-21 | Naphat (PR #12) |
| 2026-11-12 | Claude Code | F-01 v2 review fixes: sign-out failure, 5xx login message, central 401 handling, session cleanup, stale cookie, dummy hash; tests T-01-16..22 | Nantakorn (PR #13) |
| 2026-11-12 | Claude Code | F-03 contract draft, GET /api/requests/mine and /:id, My requests and detail pages, tests | Naphat (PR #14) |
| 2026-11-13 | Claude Code | F-04 contract (API + UI draft), F-04a state machine, decision validation, queue and approve/reject API, tests T-04-01..12 | Nantakorn (PR #15) |
| 2026-11-13 | Claude Code | F-04 contract v2 (UI section), F-04b review queue page, Decision section on the detail page, tests T-04-14..22 | Naphat (PR #16) |
| 2026-11-15 | Claude Code | E2E test plan, Playwright set-up (config, DB reset/seed guard), four Sprint 1 journeys | Nantakorn (PR #17) |
| 2026-11-17 – 11-22 | Claude Code | Lab 5: cloud-readiness check, Docker image and compose, CI on pull requests, GCP set-up, Deploy demo workflow, releases v0.1.1/v0.1.2 | Nantakorn (PRs #22, #23, #24, #25, #27, #34, #35) |
| 2026-11-22 | Claude Code | Lab 5 Ep.7 release B: home page sentence and its test (#30); staging fast-forwarded to main | Naphat (PR #36) |
| 2026-11-26 | Claude Code | Lab 6: UAT handoff v2 and results, DEF-EX-01 RED/GREEN fix (T-04-23), `/api/version` and footer, release v0.2.1 | Nantakorn (PRs #38, #40, #42, #43, #44) |
| 2026-11-27 | Claude Code | F-05 contract v1 (drafts: D-18..D-23, check order, migrations, AC-05-1..12, T-05-01..23), SRS/SDS/traceability rows; reviewed by Member A before code | Naphat (PR #56) |
| 2026-11-27 | Claude Code | F-06 contract v1 (return/resubmit: D-29..D-33, check order, migration, AC-06-1..11, T-06-01..18), SRS/SDS/traceability rows; reviewed by Member A before code | Naphat (PR #62) |
| 2026-11-27 | Claude Code | CR-01 (Lab 7): impact analysis, F-04 v4/v4.1 contract, RED/GREEN tests T-04-24..29, release v0.3.0 | Nantakorn (PRs #46, #47, #57) |
| 2026-11-28 | Claude Code | F-08 contract v1 (filters: D-24..D-28, check order, validation messages, AC-08-1..10, T-08-01..17); reviewed by Member B before code | Nantakorn (PR #58) |
| 2026-11-28 | Claude Code | F-08 implementation (filters.ts, FilterBar, useFilteredList; red/green tests T-08-01..17) | Nantakorn (PR #59) |
| 2026-11-28 | Claude Code | F-07 contract v1 (D-02 = 50,000, D-34..D-38, two-stage check order, migration) and F-09 contract v1 (D-39..D-42, decision summary); for review by Member B before code | Nantakorn (PR #60) |
| 2026-11-28 | Claude Code | F-09 implementation (summary.ts, parseDateRange, DecisionSummaryPage; red/green tests T-09-01..11) | Nantakorn (PR #61) |
| 2026-11-29 | Claude Code | F-05 implementation (migrations, drafts in submit.ts, Save draft / Edit page / Submit on the detail page; red/green tests T-05-01..23, E2E-05, T-08-11); reviewed by Member A | Naphat (PR #63) |
| 2026-11-29 | Claude Code | F-06 implementation (return through decide(), resubmit from RETURNED, edit guard; Return / Resubmit UI; red/green tests T-06-01..18, E2E-06); reviewed by Member A | Naphat (PR #64) |
| 2026-11-29 | Claude Code | F-07 implementation (migrations, decide() stages, second-reviewer round-robin, queue stage, detail UI; red/green tests T-07-01..15) | Nantakorn (PR #65) |
| 2026-11-29 | Claude Code | Deliverable 2 docs (decisions, ER and state diagrams), release v0.4.0, D-37 guard tests, Lab 7 report draft | Nantakorn (PRs #67, #68, #69, #70) |
| 2026-11-29 – 12-13 | Claude Code | Drafts of Nantakorn's PR review comments (#67–#92) and the AF-F01 triage (#87) | Nantakorn (read each draft and posted it) |
| 2026-12-03 – 12-10 | Claude Code | #71 UI polish, #73 Bangkok dates (D-43), #72 limits from the server (D-44), RED/GREEN and review fixes | Nantakorn (PRs #81, #82, #83) |
| 2026-12-10 – 12-13 | Claude Code | Release notes and checks for v0.5.0 and v1.0.0, record of the final UAT results | Nantakorn (PRs #85, #88, #89, #91) |
| 2026-12-11 – 12-13 | Claude Code | Final UAT handoff v3/v3.1 (cases UAT-01..12; UAT-11 step 12 corrected after AF-F01) | Naphat (PR #86) |
| 2026-12-12 – 12-13 | Claude Code | Final report draft and demo video script | Naphat and Nantakorn (each read the whole report and script; no PR) |
| 2026-12-13 | Claude Code | E2E-07..09 (two-stage approval, filters, My decisions), test helpers, CI evidence and traceability rows (#74) | Naphat (PR #90) |
