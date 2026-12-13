# Final UAT results received from TH-001_P3 (LoungCheu)

TH-001_P3 was the **UAT Team** for ApprovalFlow in the final round. This folder keeps their results exactly as they sent them; we did not edit the workbook or the screenshots.

| Item | Value |
|---|---|
| Product Team | TH-005_P5 (ApprovalFlow) |
| UAT Team | TH-001_P3 (LoungCheu): Paphangkorn Luanseng, Jetanin Naitho |
| Handoff | [`docs/final/uat-handoff.md`](https://github.com/AlphabetCG/approvalflow/blob/f6f2180/docs/final/uat-handoff.md) v3 (11 Dec 2026), UAT-11 step 12 re-evaluated against v3.1 (13 Dec 2026), issue #76 |
| Tested version | tag `v0.5.0`, commit `397cf309734c8ee8c11a0dba1c1f1ea43e501363`, revision `approvalflow-00011-sgx` |
| URL | <https://approvalflow-lecxxyja2q-as.a.run.app> |
| Test window | 12 Dec 2026 17:57–22:11 (Asia/Bangkok), two testers, Chrome and Edge on Windows 11 |
| Received | 13 Dec 2026, Discord, as a zip in Google Drive |
| Files | [`ApprovalFlow-final-UAT-results-P3.xlsx`](ApprovalFlow-final-UAT-results-P3.xlsx) (sheets Session, Version checks, Results, Findings, Decision); `screens-jetanin/` (54 PNG); `screens-paphangkorn/` (68 PNG) |

**Version check:** both testers saw `397cf30 · approvalflow-00011-sgx` in the footer and the same commit and revision at `/api/version` at the start. Jetanin's second session (after a pause, 22:01–22:11) was checked by the footer only, as the workbook says.

## Results

| Case | Tester | Result against v3 | Result against v3.1 | Evidence |
|---|---|---|---|---|
| UAT-01 | Paphangkorn | PASS | PASS | UAT-01-1 … 9 |
| UAT-02 | Jetanin | PASS | PASS | UAT-02-2 … 5, UAT-02-8-extra-account, UAT-10-A5, A7 |
| UAT-03 | Jetanin | PASS | PASS | UAT-03-3 … 5 |
| UAT-04 | Jetanin | PASS | PASS | UAT-04-2 … 7 |
| UAT-05 | Paphangkorn | PASS | PASS | UAT-05-1 … 4 |
| UAT-06 | Paphangkorn | PASS | PASS | UAT-06-1 … 6 |
| UAT-07 | Jetanin | PASS | PASS | UAT-07-2 … 5 |
| UAT-08 | Paphangkorn | PASS | PASS | UAT-08-1 … 10, UAT-08-3-supp, first attempt UAT-08-run1-* |
| UAT-09 | Jetanin | PASS | PASS | UAT-09-1 … 13 |
| UAT-10 | Jetanin | PASS | PASS | UAT-10-A*, UAT-10-B* |
| UAT-11 | Paphangkorn | **FAIL** (step 12, AF-F01) | PASS | UAT-11-1a … 12, UAT-11-12-recheck |
| UAT-12 | Paphangkorn | PASS | PASS | UAT-12-1 … 9b |
| **Total** | | **11 PASS / 1 FAIL** | **12 PASS** | |

## Finding

| ID | Case / step | What they saw | Our triage | Their re-evaluation |
|---|---|---|---|---|
| AF-F01 | UAT-11 step 12 | `/reviews?status=SUBMITTED` shows the normal Review queue and no error (12 Dec 19:29, re-checked 19:34) | Not a defect: the handoff v3 expected result was wrong. The page has no Status filter and does not send `status` to the API; the 400 rule is API-only (T-08-09). Handoff corrected to v3.1. Issue #87. | PASS against v3.1, from the observed result, no new run (13 Dec 2026 01:08) |

## Decision

**Accept** on `397cf30 · approvalflow-00011-sgx` (tag `v0.5.0`), by Paphangkorn Luanseng / TH-001_P3, 13 Dec 2026 01:08. All 12 cases PASS against handoff v3.1; no open defects.

## Notes in their workbook (not defects)

- **UAT-08:** the first attempt was aborted because the tester clicked *Submit request* instead of *Save draft*. It left `UAT-P3F-08 Desk lamp` as SUBMITTED. The case was re-run as `UAT-P3F-08R` and passed. Step 3 has no screenshot; UAT-08-3-supp (the same image as UAT-11-7) supports it.
- **UAT-09:** a requester tab that was not reloaded still showed the earlier "Changes saved." banner after the request was approved in another tab. Not reproduced with a fresh load; they did not report it as a defect.
- **UAT-10:** UAT-10-B1a, B1b and B1c are byte-identical; the four separate requests L1–L4 are shown by the later screenshots.
- **UAT-02:** the last My requests screenshot is of REV-ENG2, not REQ-ENG2; the extra request `UAT-P3F-02 zero` (10 THB) was added by hand and excluded from the case.
- **UAT-03, 04, 07, 09, 10:** some steps have no screenshot; the tester confirmed them in chat.

## Privacy check

Before adding the files to this public repository we looked at all 122 screenshots. They show only the seeded `@example.com` test accounts and the public app URL; no password is visible (password fields are empty), and the workbook says the password was not recorded.
