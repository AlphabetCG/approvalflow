# Sprint 2: completion and evidence (Deliverable 2, Part B)

Sprint 2 goal (`docs/sprints/plan.md`): drafts, return/resubmit, multi-stage approval, filtering (F-05..F-08), on top of the accepted Sprint 1 release.
Every feature followed the same workflow: contract PR reviewed by the other member **before any code**, then a RED commit (tests fail on missing behavior, CI run recorded), then GREEN, then a reviewed PR into `staging`.

State on `staging` at `2c0b8e5` (after #65): CI run [46257546835](https://github.com/AlphabetCG/approvalflow/actions/runs/46257546835) on the same tree: server **295/295**, client **84/84**, E2E **6/6** (E2E-01..04 Sprint 1, E2E-05 drafts, E2E-06 return and resubmit).

## Completion table

| Feature | Owner / reviewer | Contract (approved PR) | Implementation PR | RED (commit, CI run) | GREEN (commit, CI run) | Status |
|---|---|---|---|---|---|---|
| [F-05](F-05.md) Drafts and editing rules | Nantakorn / Naphat | v2, [#56](https://github.com/AlphabetCG/approvalflow/pull/56) | [#63](https://github.com/AlphabetCG/approvalflow/pull/63) | `a79779d`, [46249774099](https://github.com/AlphabetCG/approvalflow/actions/runs/46249774099): server 18 failed, client 10 failed (local) | `377afcb`, [46250296529](https://github.com/AlphabetCG/approvalflow/actions/runs/46250296529): server 253/253, client 73/73, E2E 5/5 | **Done** on `staging` (manual check open) |
| [F-06](F-06.md) Return and resubmit | Nantakorn / Naphat | v1.1, [#62](https://github.com/AlphabetCG/approvalflow/pull/62); v1.2 (review points) in #64 | [#64](https://github.com/AlphabetCG/approvalflow/pull/64) | `644703e`, [46255550225](https://github.com/AlphabetCG/approvalflow/actions/runs/46255550225): server 14 failed, client 7 failed (local) | `889e310`, [46255533788](https://github.com/AlphabetCG/approvalflow/actions/runs/46255533788): server 278/278, client 80/80, E2E 6/6 | **Done** on `staging` (manual check open) |
| [F-07](F-07.md) Multi-stage approval | Naphat / Nantakorn | v1.1, [#60](https://github.com/AlphabetCG/approvalflow/pull/60) | [#65](https://github.com/AlphabetCG/approvalflow/pull/65) | `3419fde`, [46256125276](https://github.com/AlphabetCG/approvalflow/actions/runs/46256125276): server 9 failed + T-08-06 (enum), client 4 failed (local) | `d62e602`, [46256461136](https://github.com/AlphabetCG/approvalflow/actions/runs/46256461136): server 270/270, client 77/77, E2E 5/5; with F-06 merged `95155db`, [46257546835](https://github.com/AlphabetCG/approvalflow/actions/runs/46257546835): 295/295, 84/84, 6/6 | **Done** on `staging` (manual check open, one test follow-up) |
| [F-08](F-08.md) Filtering and search | Naphat / Nantakorn | v1, [#58](https://github.com/AlphabetCG/approvalflow/pull/58); v1.1 (review points) in #59 | [#59](https://github.com/AlphabetCG/approvalflow/pull/59) | `c4b5edd`, [46153824500](https://github.com/AlphabetCG/approvalflow/actions/runs/46153824500): server 13 failed, client 6 failed (local) | `14ad815`, [46154160525](https://github.com/AlphabetCG/approvalflow/actions/runs/46154160525): server 217/217, client 58/58, E2E 4/4; T-08-11 added with F-05 (`377afcb`) | **Done** on `staging` (manual check open) |

Decisions accepted in the contract reviews: D-18..D-23 (F-05), D-24..D-28 (F-08), D-29..D-33 (F-06), D-02 and D-34..D-38 (F-07), recorded in [`docs/srs.md`](../../srs.md) §7. Per-test status with commits: [`docs/traceability.md`](../../traceability.md).

## Evidence index

| Feature | RED server | RED client | GREEN |
|---|---|---|---|
| F-05 | [EV-F05-RED-server-ci_a79779d](evidence/EV-F05-RED-server-ci_a79779d.txt) | [EV-F05-RED-client](evidence/EV-F05-RED-client.txt) | [EV-F05-GREEN-ci_377afcb](evidence/EV-F05-GREEN-ci_377afcb.txt) |
| F-06 | [EV-F06-RED-server-ci_644703e](evidence/EV-F06-RED-server-ci_644703e.txt) | [EV-F06-RED-client](evidence/EV-F06-RED-client.txt) | [EV-F06-GREEN-ci_889e310](evidence/EV-F06-GREEN-ci_889e310.txt) |
| F-07 | [EV-F07-RED-server-ci_3419fde](evidence/EV-F07-RED-server-ci_3419fde.txt) | [EV-F07-RED-client_3419fde](evidence/EV-F07-RED-client_3419fde.txt) | [EV-F07-GREEN-ci_d62e602](evidence/EV-F07-GREEN-ci_d62e602.txt) |
| F-08 | [EV-F08-RED-server-ci_c4b5edd](evidence/EV-F08-RED-server-ci_c4b5edd.txt) | [EV-F08-RED-client_c4b5edd](evidence/EV-F08-RED-client_c4b5edd.txt) | [EV-F08-GREEN-ci_14ad815](evidence/EV-F08-GREEN-ci_14ad815.txt) |

Client red runs are local (the CI job stops at the first failing step, the server tests); server red runs are CI runs on the RED commit.

## Deviations from the contracts (recorded, not hidden)

| Feature | Planned | What happened | Where recorded |
|---|---|---|---|
| F-05 | T-05-08 as a guard (passes before and after) | Before F-05 `PATCH /:id` and `POST /:id/submit` do not exist, so the router answers 404 `Unknown API route`, not `Request not found`: the test was red | EV-F05-RED-server, traceability, PR #63 (agreed by the reviewer) |
| F-06 | T-06-06 as the only guard | Its fixture builds the `RETURNED` request through `POST /return`, so before F-06 it fails at the fixture: red. T-06-05 red as planned in v1.2 | EV-F06-RED-server, traceability, PR #64 (agreed) |
| F-07 | Only F-07 tests red | T-08-06 also red on the RED commit, because the migration adds `SECOND_REVIEW` to the enum that F-08's status message lists; expected message updated in GREEN | EV-F07-RED-server, PR #65 |
| F-08 | – | none | – |

The expected messages of T-05-07 / T-05-22 (F-05) and the status list of T-08-06 (F-08) changed when F-06 and F-07 added statuses; each change was recorded in the contract that caused it (F-06 v1.1, F-07 v1.1) before the test was edited.

## Incomplete work (disclosed)

| Item | Feature | Plan |
|---|---|---|
| Manual browser check (labelled manual in each DoD) | F-05, F-06, F-07, F-08 | On the Sprint 2 release build after deploy (Part E), with the seed users; results added to each contract's DoD |
| Migrations on Cloud Run (`add_draft_status`, `drafts_without_reviewer`, `add_returned_status`, `add_second_review_status`, `add_second_reviewer`) | F-05..F-07 | Applied by the migrate job of the Sprint 2 release (Part E) |
| Test for "return at stage 2 is 409" (F-07 D-37); behavior is correct (`nextStatus` gives null), no test guards it yet | F-07 | Small follow-up PR (requested in the #65 review) |
| Non-blocking review notes kept as technical debt: detail-page notice read from `location.state` survives a reload (#63); submit errors always reload (#63); 20,000 limit and message duplicated in client and server (Lab 7) | F-05, CR-01 | Sprint 3 hardening |
