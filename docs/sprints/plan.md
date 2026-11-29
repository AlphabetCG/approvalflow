# Three-Sprint Plan

| Sprint | Goal | Features | Dependencies | Checkpoint |
|---|---|---|---|---|
| 1 | Small deployable slice: sign in, submit, review, decide, with history and access rules | F-01, F-02, F-03, F-04 | – | Deliverable 1, 8 Nov 2026 |
| 2 | Core expansion: drafts, return/resubmit, multi-stage approval, filtering | F-05, F-06, F-07, F-08 | Sprint 1 | Deliverable 2, 29 Nov 2026 |
| 3 | Reporting, hardening, UAT fixes | F-09 + defects | Sprint 2 | Final, 13 Dec 2026 |

Sprint 1 scope rationale: F-01..F-04 are the smallest slice that is useful end to end (sign in, submit, get a reviewer, decide, see the history) and that exercises every access rule (NFR-01, NFR-03, BR-01, BR-02, BR-07). Drafts, return, two stages and filters all build on that state machine, so they wait for Sprint 2.

## Status at Deliverable 2 (2026-11-29)

| Feature | Sprint | Status | Merged |
|---|---|---|---|
| F-01..F-04 | 1 | Done, released v0.2.0 (UAT accepted by TH-001_P3) | Sprint 1 |
| CR-01 (BR-08) | 1 (change, Lab 7) | Done, released v0.3.0 | #46, #47, #57 |
| F-05 Drafts | 2 | Done | #56 (contract), #63 |
| F-06 Return and resubmit | 2 | Done | #62 (contract), #64 |
| F-07 Multi-stage approval | 2 | Done | #60 (contract), #65 |
| F-08 Filtering | 2 | Done | #58 (contract), #59 |
| F-09 Decision summary | 3 | Done early (Deliverable 2 needs one Sprint 3 workflow) | #60 (contract), #61 |

## Remaining work to the final checkpoint (13 Dec 2026)

| Week | Work | Owner |
|---|---|---|
| 30 Nov – 6 Dec | Sprint 3 UAT with TH-001_P3 on the v0.4.0 release (F-05..F-09 journeys); fix the defects it finds (RED/GREEN, as DEF-EX-01) | both |
| 30 Nov – 6 Dec | Technical debt from Lab 7 / reviews: one shared source for the 20,000 / 50,000 limits, footer padding, Bangkok time zone in `formatDateTime`, notice from `location.state` (F-05 review) | Naphat |
| 30 Nov – 6 Dec | E2E journeys for F-07 (two stages) and F-08 / F-09; manual browser checks labelled manual | Nantakorn |
| 7 – 13 Dec | Stretch, only if time allows: Admin user management (SRS §2), `RequestHistory(actorId, createdAt)` index for F-09 | both |
| 7 – 13 Dec | Final release on `main`, deploy, smoke and persistence check, final report | both |
