# ApprovalFlow — Final UAT handoff (Final Delivery, Part D)

**Product Team:** TH-005_P5 (ApprovalFlow) — Naphat Utabuawong (67070501015), Nantakorn Pinsupaporn (67070501028)
**UAT Team:** TH-001_P3 (LoungCheu) — Paphangkorn Luanseng (67070501083), Jetanin Naitho (67070501011)
**Issue:** #76 · **Version history:** v1–v2 (24–26 Nov 2026) – Sprint 1 handoff for Lab 6 ([`docs/labs/lab-06/uat-handoff.md`](../labs/lab-06/uat-handoff.md)) · **v3 (2026-12-11)** – final round: the full product (Sprints 1–3) on `v0.5.0`. UAT-01..07 re-used with the Sprint 2 changes to their expected results; UAT-08..12 added for F-05..F-09 and the approval limits (BR-08, D-02). · **v3.1 (2026-12-13)** – after finding AF-F01 (#87): UAT-11 step 12 expected result corrected; the Review queue page ignores a `status` in the URL, and only the API refuses it. No change to the tested version.

## 1. What you are testing

| Item | Value |
|---|---|
| Application | ApprovalFlow — employees submit expense/purchase requests; a reviewer in their department approves, rejects or returns them; requests above 50,000 THB need a second approval |
| Deployed URL | <https://approvalflow-lecxxyja2q-as.a.run.app> |
| Tested release | tag `v0.5.0`, commit `397cf309734c8ee8c11a0dba1c1f1ea43e501363` (`397cf30`, `main`), release PR #85 |
| Cloud Run revision / image | `approvalflow-00011-sgx` (100% traffic), deployed by Deploy demo run [48759992448](https://github.com/AlphabetCG/approvalflow/actions/runs/48759992448) on 11 Dec 2026 17:08 (ICT); image digest as pushed `sha256:07092255f387df5ebcd52a8beb59fa9961773099812347d359ca82611a95eb4c` |
| Version check | The footer of every page shows `Version 397cf30 · approvalflow-00011-sgx`. `<URL>/api/version` returns the full commit and the revision. **Check it before each test session** and write it in your results. |
| Difference v0.2.0 (Lab 6) → v0.5.0 | F-05 drafts, F-06 return and resubmit, F-07 two-stage approval above 50,000 THB, F-08 filters, F-09 decision summary, CR-01 (an approval above 20,000 THB needs a comment), dates always in Bangkok time, UI polish, version footer |
| Repository | <https://github.com/AlphabetCG/approvalflow> |

**In scope:** sign in/out; submit a request or save it as a draft; edit and submit a draft; automatic reviewer assignment; My requests with filters; request detail with history; Review queue with filters; approve, reject and return; resubmit a returned request; second approval above 50,000 THB; My decisions summary.
**Out of scope (not part of this acceptance):** an Administrator role, user management, deleting or cancelling a request, attachments, notifications, free-text search, paging, CSV export or charts. Reporting their absence is an enhancement, not a defect.

**Version promise:** we will not deploy to this URL during the test window (§7) without telling you first in the IG group. A fix release is announced with its tag, commit and revision before you re-test.

## 2. Accounts

All accounts are synthetic and the same as in Lab 6. **The password (same for all accounts) is sent by private message on IG; it is not in this document or in Git.**

| Label | Email | Name shown | Role | Department |
|---|---|---|---|---|
| REQ-ENG1 | `req.eng1@example.com` | Anan (Engineering requester) | Requester | Engineering |
| REQ-ENG2 | `req.eng2@example.com` | Busaba (Engineering requester) | Requester | Engineering |
| REQ-FIN1 | `req.fin1@example.com` | Ekachai (Finance requester) | Requester | Finance |
| REV-ENG1 | `rev.eng1@example.com` | Chai (Engineering reviewer) | Reviewer | Engineering |
| REV-ENG2 | `rev.eng2@example.com` | Duangjai (Engineering reviewer) | Reviewer | Engineering |
| REV-FIN1 | `rev.fin1@example.com` | Fah (Finance reviewer) | Reviewer | Finance |
| REV-FIN2 | `rev.fin2@example.com` | Ganya (Finance reviewer) | Reviewer | Finance |

## 3. Rules you need to know

**From Sprint 1 (unchanged):**
- **Reviewer assignment is automatic and rotates** between the reviewers of the requester's department. **After every submit, write down the reviewer email shown in the message** and use that account. "The assigned reviewer" below always means that account.
- A reviewer never reviews their own request. When a reviewer submits a request it always goes to the **other** reviewer of their department (each department has exactly two reviewers). Some cases use this to get a fixed reviewer.
- Amount: greater than 0, at most 100,000, at most 2 decimal places. Title, category and description are required.
- A reject needs a reason of 10–1,000 characters after trimming.
- Users see only their own requests and the requests assigned to them as reviewer. Anything else shows **"Request not found."**, the same as a request that does not exist.

**New since Lab 6:**
- **Drafts (F-05):** **Save draft** stores a request as `DRAFT` with no reviewer. Only its requester can see, edit or submit it. Submitting assigns the reviewer.
- **Return (F-06):** the assigned reviewer can **Return** a request with a reason (10–1,000 characters, as for reject). The requester can then edit it and **Resubmit**; it goes back to the **same** reviewer and keeps its first submit time.
- **High-value comment (CR-01, BR-08):** approving a request **above 20,000.00 THB** needs a comment of at least 10 characters. At exactly 20,000.00 the comment is optional.
- **Two approvals (F-07):** a request **above 50,000.00 THB** needs two approvals. The first approval moves it to `SECOND_REVIEW` and assigns the other reviewer of the department as second reviewer. Only the second reviewer can then approve or reject it; there is no Return at stage 2. At exactly 50,000.00 one approval is final.
- **Edit rule:** only a `DRAFT` or a `RETURNED` request can be edited.
- **Dates (F-08):** all times are shown in **Bangkok time**, and the date filters use Bangkok calendar days, From and To both included.
- **My decisions (F-09):** a reviewer sees counts of **their own** approvals, rejections and returns, and the total amount they approved. A stage-1 and a stage-2 approval count once each, for the reviewer who made it.

## 4. Data setup and cleanup

- The database holds the 7 demo users, 4 demo requests, and the requests made during Lab 6 and our own tests. You do not need to prepare anything.
- **Each case creates its own requests**, so cases can run in any order, by either tester. Start every title with `UAT-<your team>-<case>`, e.g. `UAT-P3-08 Desk lamp`. Ignore requests without your prefix.
- There is no delete, so drafts and test requests stay in the database. That is expected.
- **Fixed-reviewer cases:** UAT-10 part B uses REV-FIN2 and UAT-12 uses REV-ENG1 as the deciding reviewer. Run **UAT-12 in one sitting** and tell the other tester not to use REV-ENG1 while it runs, because its counts compare a before and an after value.
- Use one browser window per account, or a private window for the second account, so the two sign-ins do not share a cookie. Sign out at the end of each case.
- Dates in the steps: **today** means today's date in Thailand when you run the step.

## 5. UAT cases

| ID | Category | Requirement / AC | Status since Lab 6 |
|---|---|---|---|
| UAT-01 | Normal domain journey | FR-01..FR-07; AC-01-1, AC-02-1, AC-03-1, AC-03-3, AC-04-1, AC-04-2 | Re-used; expected text updated |
| UAT-02 | Business rule / boundary (amount) | BR-04; AC-02-2, AC-02-9 | Re-used |
| UAT-03 | Business rule / boundary (reject reason) | BR-03; AC-04-3, AC-04-4, AC-04-11 | Re-used |
| UAT-04 | Forbidden role / ownership | NFR-03; AC-03-4, AC-04-6, AC-04-7, AC-04-10, AC-04-11 | Re-used; expected text updated |
| UAT-05 | Forbidden: reviewer on own request | BR-01; AC-02-5, AC-04-11 | Re-used |
| UAT-06 | State / history / persistence | BR-02, BR-07; AC-03-5, AC-04-8, AC-04-12 | Re-used |
| UAT-07 | Sign-in and session | AC-01-2, AC-01-5, AC-01-8, AC-01-9 | Re-used |
| UAT-08 | Drafts: save, edit, privacy, submit | F-05: FR-08, BR-05; AC-05-1..6, AC-05-10, AC-05-12 | New |
| UAT-09 | Return, edit, resubmit; comment rule after a raise | F-06: FR-09, BR-05, BR-08; AC-06-1, AC-06-2, AC-06-5..11 | New |
| UAT-10 | Approval limits and two-stage approval | F-07: FR-10, BR-01, D-02, D-36; BR-08 (CR-01); AC-04-13, AC-04-15, AC-07-1..6, AC-07-8, AC-07-9 | New |
| UAT-11 | Filters on My requests and Review queue | F-08: FR-11; AC-08-1..5, AC-08-7, AC-08-8, AC-08-10, AC-08-11 | New |
| UAT-12 | My decisions summary | F-09: FR-12, NFR-03; AC-09-1, AC-09-3, AC-09-5, AC-09-8 | New |

**How the screens show things:**
- A history entry reads `<Action> by <Name> (<email>) · <from> → <to> · <date, time>`, e.g. "Submitted by Anan (Engineering requester) (req.eng1@example.com) · – → SUBMITTED · 11 Dec 2026, 17:30". An approve comment is shown as "Comment: …"; a reject or return reason as "Reason: …".
- Statuses are shown as their code: `DRAFT`, `SUBMITTED`, `RETURNED`, `SECOND_REVIEW`, `APPROVED`, `REJECTED`.

---

### UAT-01 — Submit, approve, and see the result (normal journey)

**Purpose:** a requester's request reaches the right reviewer, is approved, and the requester sees the outcome.
**Roles:** REQ-ENG1, then the assigned reviewer (REV-ENG1 or REV-ENG2). **Preconditions:** signed out.
**Inputs:** Title `UAT-<team>-01 Team lunch`; Category `Training`; Amount `1500.50`; Description `Lunch for the onboarding workshop`; approve comment `Within budget`.

| # | Action | Expected result |
|---|---|---|
| 1 | Open the URL; sign in as REQ-ENG1. | Header: links My requests and New request, "Anan (Engineering requester) · Requester", Sign out. **No** "Review queue" or "My decisions" link. |
| 2 | Click **New request**; enter the inputs; click **Submit request**. | "Request submitted. Status: SUBMITTED. Reviewer: rev.eng1@example.com." **or** "…rev.eng2@example.com.", with a **View request** link. The form is empty again. **Write down this reviewer.** |
| 3 | Click **My requests**. | The new request is above all older non-draft requests (newest first): Title as entered, Category Training, Amount 1,500.50, Status `SUBMITTED`, Submitted = now (Bangkok time), Reviewer = the name of the reviewer from step 2. Drafts, if any, are listed above it. |
| 4 | Open the request. | Amount (THB) `1,500.50`; Reviewer = name and email from step 2. History has one entry: "Submitted by Anan … · – → SUBMITTED · <time>". **No** Decision section, **no** Edit or Submit button. |
| 5 | Sign out; sign in as the reviewer from step 2. Click **Review queue**. | Columns Title, Requester, Category, Amount (THB), Submitted, Stage. A row `UAT-<team>-01 Team lunch`, Requester Anan (Engineering requester), Training, 1,500.50, Stage `1`. Oldest submitted at the top; older rows from other testers may appear above it. |
| 6 | Open it. | Decision section with **Comment or reason**, hint "Optional when approving. Required when rejecting or returning (10–1000 characters).", buttons **Approve**, **Reject**, **Return**. |
| 7 | Type `Within budget`; click **Approve**. | "Request approved." Status `APPROVED`. A second history entry: "Approved by <reviewer> · SUBMITTED → APPROVED", "Comment: Within budget". The Decision section disappears. |
| 8 | Click **Review queue**. | The request is no longer listed. |
| 9 | Sign out; sign in as REQ-ENG1; open the request from **My requests**. | Status `APPROVED`; history shows both entries in order (Submitted, then Approved with the comment). |

### UAT-02 — Amount boundaries

**Purpose:** invalid amounts are refused and nothing is stored; the exact limits are accepted.
**Role:** REQ-ENG2. **Preconditions:** signed out.
**Inputs:** Category `Supplies`; Description `Boundary test`; title and amount per row.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as REQ-ENG2; open **New request**. | Empty form. |
| 2 | Title `UAT-<team>-02 zero`, Amount `0`; **Submit request**. | Under Amount: "Amount must be greater than 0". No success message. |
| 3 | Change Amount to `100000.01`; submit. | "Amount must be at most 100000". No success message. |
| 4 | Change Amount to `12.345`; submit. | "Amount must have at most 2 decimal places". No success message. |
| 5 | Clear Title; Amount `10`; submit. | "Title is required". No success message. The other fields keep their values. |
| 6 | Title `UAT-<team>-02 min`, Amount `0.01`; submit. | "Request submitted. Status: SUBMITTED. Reviewer: …" |
| 7 | Title `UAT-<team>-02 max`, Category `Supplies`, Amount `100000`, Description `Boundary test`; submit. | "Request submitted. Status: SUBMITTED. Reviewer: …" |
| 8 | Open **My requests**. | Exactly two `UAT-<team>-02` requests: "max" (100,000.00) above "min" (0.01), both `SUBMITTED`. **No** request for the refused attempts (steps 2–5). |

### UAT-03 — Reject needs a reason of at least 10 characters

**Purpose:** a short reason is refused without changing the request; a valid reason rejects it and the requester sees why.
**Roles:** REQ-FIN1, then the assigned reviewer (REV-FIN1 or REV-FIN2).
**Inputs:** Title `UAT-<team>-03 Taxi`; Category `Travel`; Amount `350`; Description `Airport taxi`; reasons exactly as in the steps.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as REQ-FIN1; submit the request. | Success message; write down the reviewer (rev.fin1 or rev.fin2). |
| 2 | Sign out; sign in as that reviewer; open the request from **Review queue**. | Decision section shown. |
| 3 | Type `No budget` (9 characters); click **Reject**. | Under the field: "A rejection needs a reason of at least 10 characters". Status still `SUBMITTED`; history still has one entry. |
| 4 | Type `   ` (spaces only); click **Reject**. | Same message; nothing changes. |
| 5 | Type `No budget left` (14 characters); click **Reject**. | "Request rejected." Status `REJECTED`; new history entry "Rejected … · SUBMITTED → REJECTED", "Reason: No budget left". The Decision section disappears. |
| 6 | Sign out; sign in as REQ-FIN1; open the request. | Status `REJECTED`; history shows "Reason: No budget left". |

### UAT-04 — Other users' requests and reviewer-only pages are protected

**Purpose:** a requester cannot use reviewer functions; nobody can open a request that is not theirs or assigned to them; the protected request is unchanged.
**Roles:** REQ-ENG1, REQ-FIN1, REV-FIN1, the assigned Engineering reviewer.
**Inputs:** Title `UAT-<team>-04 Monitor`; Category `Equipment`; Amount `5900`; Description `Second screen`.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as REQ-ENG1; submit the request; write down the reviewer. Open it and **copy the page URL** (`…/requests/<id>`). Sign out. | Request `SUBMITTED`. |
| 2 | Sign in as REQ-FIN1 (another requester). Paste the copied URL. | "Request not found." and a My requests link. No title, amount, description or history. |
| 3 | Still as REQ-FIN1: check the header, then type `<URL>/reviews` in the address bar. | Header has no "Review queue" or "My decisions" link. The Review queue page shows the message "Requires role REVIEWER" and **no** table. |
| 4 | Change the end of the copied URL by one character and open it. | "Request not found." — the same page as step 2. |
| 5 | Sign out; sign in as REV-FIN1 (a reviewer in another department). Paste the copied URL. | "Request not found." No Decision section. |
| 6 | Open **Review queue**. | The `UAT-<team>-04` request is **not** listed. |
| 7 | Sign out; sign in as the assigned Engineering reviewer (step 1); open the request. | Status still `SUBMITTED`; history has only "Submitted". Nothing was changed by steps 2–6. You may approve it at the end of testing. |

### UAT-05 — A reviewer cannot decide their own request

**Purpose:** when a reviewer submits a request it goes to the other reviewer, and the submitter cannot decide it.
**Roles:** REV-ENG1, then REV-ENG2.
**Inputs:** Title `UAT-<team>-05 Keyboard`; Category `Equipment`; Amount `990`; Description `Replacement keyboard`.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as REV-ENG1; **New request**; submit. | Success message; Reviewer: **rev.eng2@example.com** (never rev.eng1). |
| 2 | Open the request from **My requests**. | Status `SUBMITTED`. **No Decision section** (no Approve, Reject or Return). |
| 3 | Open **Review queue**. | The request is **not** in REV-ENG1's queue. |
| 4 | Sign out; sign in as REV-ENG2; open **Review queue**. | The request is listed, Stage `1`. |

### UAT-06 — A decided request stays decided, and history is kept

**Purpose:** once a request is decided it cannot be decided again; the history is complete and persists across sessions.
**Roles:** REQ-ENG2, then the assigned reviewer.
**Inputs:** Title `UAT-<team>-06 Course`; Category `Training`; Amount `2400`; Description `Online course`; approve comment `OK for Q4`; second attempt reason `Changed my mind`.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as REQ-ENG2; submit; write down the reviewer; sign out. | `SUBMITTED`. |
| 2 | Sign in as the reviewer. Open the request in **two tabs** (A and B). | Both tabs show the Decision section. |
| 3 | In tab A: comment `OK for Q4`; **Approve**. | "Request approved." Status `APPROVED`. |
| 4 | In tab B (still showing the old page): reason `Changed my mind`; **Reject**. | Message "This request is already APPROVED". The page reloads and shows status `APPROVED`; the Decision section is gone. |
| 5 | Reload tab B. | Status `APPROVED`. History has exactly **two** entries: Submitted, Approved (Comment: OK for Q4). **No** "Rejected" entry. |
| 6 | Sign out; sign in as REQ-ENG2; open the request. | Same status and the same two history entries, oldest first, each with actor, `from → to` and time. |

### UAT-07 — Sign-in and sign-out

**Purpose:** wrong credentials are refused without revealing which part was wrong; sign-out really ends the session.
**Role:** REQ-ENG1.

| # | Action | Expected result |
|---|---|---|
| 1 | Open the URL signed out; try to open `<URL>/requests`. | The login page is shown instead. |
| 2 | Email `req.eng1@example.com`, password `wrong-password-1`; **Sign in**. | "Email or password is incorrect". The email stays in the field. |
| 3 | Email `nobody@example.com`, any password; **Sign in**. | The same message as step 2. |
| 4 | Email ` REQ.ENG1@Example.com ` (capitals, spaces around) with the correct password. | Signed in as Anan (Engineering requester). |
| 5 | **Sign out**. Then press the browser **Back** button, and reload. | The login page; My requests is not shown again. |

### UAT-08 — Drafts: save, edit, keep private, submit

**Purpose:** a draft is stored without a reviewer, is visible and editable only by its requester, and becomes a normal request when submitted.
**Roles:** REQ-ENG1, REV-ENG1, REV-ENG2, REQ-ENG2.
**Inputs:** Title `UAT-<team>-08 Desk lamp`; Category `Equipment`; Amount `750`; Description `LED desk lamp`; later Amount `820`.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as REQ-ENG1; **New request**; leave the form empty; click **Save draft**. | Field messages (e.g. "Title is required"). Nothing is saved; the page stays on New request. |
| 2 | Enter the inputs; click **Save draft**. | The detail page opens with "Draft saved." Status `DRAFT`; Reviewer "Not assigned yet"; Submitted "Not submitted". Buttons **Edit** and **Submit request**. History: one entry "Created as draft by Anan … · – → DRAFT". **Copy the page URL.** |
| 3 | Click **My requests**. | The draft is at the **top** of the list (drafts first): Status `DRAFT`, Submitted "Not submitted", Reviewer "—". |
| 4 | Open it; click **Edit**. | "Edit request" form filled with the saved values; buttons **Save changes** and **Cancel**. |
| 5 | Change Amount to `0`; **Save changes**. | "Amount must be greater than 0". Nothing saved. |
| 6 | Change Amount to `820`; **Save changes**. | Back on the detail page with "Draft saved." Amount `820.00`; Status still `DRAFT`; history still **one** entry (an edit writes no history). |
| 7 | Sign out. Sign in as REV-ENG1 and paste the URL; then as REV-ENG2; then as REQ-ENG2. | Each time: "Request not found." The draft is not in either reviewer's **Review queue**. |
| 8 | Sign in as REQ-ENG1; open the draft; click **Submit request**. | "Request submitted. Status: SUBMITTED. Reviewer: <email>." without a page reload. **Write down the reviewer.** Status `SUBMITTED`; Reviewer and Submitted time filled; Edit and Submit request are gone. History: "Created as draft" (– → DRAFT), then "Submitted" (DRAFT → SUBMITTED). |
| 9 | Type `<copied URL>/edit` in the address bar. | "Only a draft or a returned request can be edited." No form. |
| 10 | Sign out; sign in as the reviewer from step 8; open **Review queue**. | `UAT-<team>-08 Desk lamp` is listed, Amount 820.00, Stage `1`. |

### UAT-09 — Return, edit, resubmit; the comment rule after a raise

**Purpose:** a reviewer can send a request back with a reason; the requester edits and resubmits it to the same reviewer; the 20,000 THB comment rule applies to the new amount.
**Roles:** REQ-FIN1, the assigned Finance reviewer (X), the other Finance reviewer.
**Inputs:** Title `UAT-<team>-09 Office chairs`; Category `Equipment`; Amount `15000`; Description `Five chairs`; later Amount `25000` and Description `Ten chairs, quotation attached`.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as REQ-FIN1; submit the request. Write down the reviewer (X) and copy the request URL. Note the **Submitted** time on the detail page. | `SUBMITTED`. |
| 2 | Sign out; sign in as X; open the request from **Review queue**. | Decision section with Approve, Reject, Return. |
| 3 | Type `Too vague` (9 characters); click **Return**. | "A return needs a reason of at least 10 characters". Status still `SUBMITTED`. |
| 4 | Type `Please add the quotation`; click **Return**. | "Request returned." Status `RETURNED`; new history entry "Returned by <X> · SUBMITTED → RETURNED", "Reason: Please add the quotation". No Decision section. |
| 5 | Open **Review queue**. | The request is **not** listed. Paste the URL: X can still read it (status `RETURNED`, history with the reason), with no Decision section. |
| 6 | Sign out; sign in as the **other** Finance reviewer; paste the URL. | "Request not found." |
| 7 | Sign out; sign in as REQ-FIN1; open **My requests**, then the request. | Status `RETURNED`; history shows the reason. Buttons **Edit** and **Resubmit**. |
| 8 | Click **Edit**; change Amount to `25000` and Description to `Ten chairs, quotation attached`; **Save changes**. | Back on the detail page with "Changes saved." Status still `RETURNED`; Amount `25,000.00`; **no** new history entry. |
| 9 | Click **Resubmit**. | "Request resubmitted. Status: SUBMITTED. Reviewer: <X's email>." — the **same** reviewer. Submitted time is the **same** as in step 1. New history entry "Resubmitted · RETURNED → SUBMITTED". |
| 10 | Sign out; sign in as X; open the request from **Review queue**. | Listed again. The hint now says "Required when approving a request over 20,000 THB, and when rejecting or returning (10–1000 characters)." |
| 11 | Leave the field empty; click **Approve**. | "Approving a request over 20,000 THB needs a comment of at least 10 characters". Status still `SUBMITTED`. |
| 12 | Type `Quotation checked`; click **Approve**. | "Request approved." Status `APPROVED`. |
| 13 | Sign out; sign in as REQ-FIN1; open the request. | History, oldest first: Submitted; Returned (Reason: Please add the quotation); Resubmitted; Approved (Comment: Quotation checked). Each with actor and `from → to`. |

### UAT-10 — Approval limits and two-stage approval (20,000 and 50,000 THB)

**Purpose:** a request above 50,000 THB needs approvals from two different reviewers, each with a comment, and only the right reviewer can act at each stage (part A); the comment rule starts above 20,000.00 and the second approval above 50,000.00, the exact limits behave as before, and a two-stage approval with nobody left for stage 2 is refused without a change (part B).

#### Part A — Two-stage journey

**Roles:** REQ-ENG2, the stage-1 reviewer (X, the one assigned), the second reviewer (Y, the other Engineering reviewer).
**Inputs:** Title `UAT-<team>-10 Server rack`; Category `Equipment`; Amount `60000`; Description `Rack for the test lab`; comments as in the steps.

| # | Action | Expected result |
|---|---|---|
| A1 | Sign in as REQ-ENG2; submit the request. Write down the reviewer (X); copy the URL. | `SUBMITTED`. The detail page shows "Needs two approvals (above 50,000 THB)". |
| A2 | Sign out; sign in as X; open **Review queue**. | The request is listed with Stage `1`. |
| A3 | Open it; leave the field empty; click **Approve**. | "Approving a request over 20,000 THB needs a comment of at least 10 characters". Nothing changes. |
| A4 | Type `Stage one approved`; click **Approve**. | "Approved at stage 1. Sent to <Y's name> for the second approval." Status `SECOND_REVIEW`; a **Second reviewer** row shows Y. History entry "Approved by <X> · SUBMITTED → SECOND_REVIEW", "Comment: Stage one approved". The Decision section disappears. |
| A5 | Open **Review queue**. | The request is **not** in X's queue. |
| A6 | Sign out; sign in as REQ-ENG2; open the request. | Status `SECOND_REVIEW`; Reviewer X and Second reviewer Y. No Decision section, no Edit. |
| A7 | Sign out; sign in as Y; open **Review queue**. | The request is listed with Stage `2`. |
| A8 | Open it. | Decision section with **Approve** and **Reject** only (**no Return**). Hint "Required when approving a request over 20,000 THB, and when rejecting (10–1000 characters)." |
| A9 | Leave the field empty; click **Approve**. | The same 20,000 THB comment message as step A3. Nothing changes. |
| A10 | Type `Final approval OK`; click **Approve**. | "Request approved." Status `APPROVED`. |
| A11 | Sign out; sign in as REQ-ENG2; open the request. | Status `APPROVED`. History, oldest first: Submitted; Approved by X (SUBMITTED → SECOND_REVIEW, Comment: Stage one approved); Approved by Y (SECOND_REVIEW → APPROVED, Comment: Final approval OK). |

#### Part B — Limit boundaries

**Roles:** REV-FIN1 as requester, so every request goes to **REV-FIN2**; then REV-FIN2.
**Inputs:** Category `Supplies`; Description `Limit test`; titles and amounts per row.

| # | Action | Expected result |
|---|---|---|
| B1 | Sign in as REV-FIN1. Submit four requests: `UAT-<team>-10 L1` `20000`; `UAT-<team>-10 L2` `20000.01`; `UAT-<team>-10 L3` `50000`; `UAT-<team>-10 L4` `50000.01`. | Each message says Reviewer: **rev.fin2@example.com**. |
| B2 | Sign out; sign in as REV-FIN2; open **L1** (20,000.00). | Hint "Optional when approving. Required when rejecting or returning (10–1000 characters)." No two-approvals note. |
| B3 | Leave the field empty; click **Approve**. | "Request approved." Status `APPROVED` (no comment needed at exactly 20,000.00). |
| B4 | Open **L2** (20,000.01); leave the field empty; click **Approve**. | Hint says a comment is required over 20,000 THB; the message "Approving a request over 20,000 THB needs a comment of at least 10 characters". Still `SUBMITTED`. |
| B5 | Type `Checked receipt`; click **Approve**. | "Request approved." `APPROVED`. |
| B6 | Open **L3** (50,000.00). | **No** "Needs two approvals" note. |
| B7 | Type `Checked receipt`; click **Approve**. | "Request approved." Status `APPROVED` in **one** step; no Second reviewer row. |
| B8 | Open **L4** (50,000.01). | "Needs two approvals (above 50,000 THB)". |
| B9 | Type `Checked receipt`; click **Approve**. | Message "No second reviewer is available in this department" (the requester REV-FIN1 and the stage-1 reviewer REV-FIN2 are the only Finance reviewers). Status still `SUBMITTED`; history still one entry; the Decision section stays. |
| B10 | Type `No second reviewer left`; click **Reject**. | "Request rejected." `REJECTED` (a reject still works; this also cleans up). |

### UAT-11 — Filters on My requests and the Review queue

**Purpose:** status, category and date filters return only matching requests of the user, use Bangkok days, can be cleared, and refuse bad values.
**Roles:** REQ-ENG1, then the assigned Engineering reviewer.
**Inputs:** a draft `UAT-<team>-11 Draft` (Other, `100`, `Filter test`) and a request `UAT-<team>-11 Paper` (Supplies, `250`, `Filter test`).

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as REQ-ENG1. Save the draft (**Save draft**), then submit the request (**Submit request**); write down the reviewer. | "Draft saved." / "Request submitted…". |
| 2 | **My requests**: Status `DRAFT`; **Apply**. | The address bar ends with `?status=DRAFT`. "Results: N" above the table. **Every** row is `DRAFT`, including `UAT-<team>-11 Draft`. |
| 3 | Status `All`, Category `Supplies`; **Apply**. | Only Supplies rows, including `UAT-<team>-11 Paper`. |
| 4 | Category `All`; From = today, To = today; **Apply**. | Only requests submitted today; the Submitted column shows today's date and the time on your clock (Bangkok time). `UAT-<team>-11 Paper` is listed; **no** draft is listed (a draft has no submit date). |
| 5 | Status `DRAFT`, From = today, To empty; **Apply**. | "No requests match these filters." with a **Clear filters** link. |
| 6 | Status `All`; From = tomorrow, To = today; **Apply**. | "To must not be before From" beside To. The list and the address bar do not change. |
| 7 | Click **Clear**. | All controls back to All / empty; the address bar has no `?…`; the full list without a "Results" line. |
| 8 | Apply Category `Supplies` again, then reload the page (F5). | The Category control still shows Supplies and the list is still filtered. |
| 9 | In the address bar, change the query to `?status=approved` (lower case) and open it. | An error message beginning "Status must be one of:"; no table. |
| 10 | Sign out; sign in as the reviewer from step 1; open **Review queue**. | The filter bar has Category, From, To, but **no** Status. |
| 11 | Category `Supplies`; **Apply**. | Only Supplies rows; `UAT-<team>-11 Paper` is listed. Category `Travel` (or any category with no rows in your queue) shows "No requests match these filters." |
| 12 | Change the address to `<URL>/reviews?status=SUBMITTED`. | **(v3.1)** The normal Review queue, the same as without the parameter, and no error. The page has no Status filter and does not send `status` to the API. (The API itself refuses `status` on the queue; that is tested at API level, T-08-09, and cannot be reached from the page.) |

### UAT-12 — My decisions summary

**Purpose:** a reviewer sees correct counts of their own decisions and the amount they approved; dates filter by decision day; requesters have no access.
**Roles:** REV-ENG2 as requester, so every request goes to **REV-ENG1**; REV-ENG1; REQ-ENG1. **Run in one sitting; nobody else uses REV-ENG1 meanwhile** (§4).
**Inputs:** three requests (Category `Other`, Description `Summary test`): `UAT-<team>-12 Approve` `1000.10`; `UAT-<team>-12 Reject` `2000`; `UAT-<team>-12 Return` `3000`.

| # | Action | Expected result |
|---|---|---|
| 1 | Sign in as REV-ENG1; click **My decisions**. | "All time" and the values Approved, Rejected, Returned, Total, Amount approved (THB). **Write down all five (the "before" values).** |
| 2 | Sign out; sign in as REV-ENG2; submit the three requests. | Each message says Reviewer: **rev.eng1@example.com**. |
| 3 | Sign out; sign in as REV-ENG1. Approve "Approve" (empty comment); reject "Reject" with `Over the budget`; return "Return" with `Please split the order`. | "Request approved." / "Request rejected." / "Request returned." |
| 4 | Click **My decisions**. | Approved = before + 1; Rejected = before + 1; Returned = before + 1; Total = before + 3; Amount approved = before + 1,000.10 THB. |
| 5 | From = today, To = today; **Apply**. | The range text shows today's date, e.g. "11 Dec 2026 – 11 Dec 2026". Each count is **at least** 1 (the three decisions from step 3) and Total = Approved + Rejected + Returned. |
| 6 | From = tomorrow, To empty; **Apply**. | "From <tomorrow>"; all counts `0`; Amount approved `0.00 THB` (zeros, not an empty page). |
| 7 | From = tomorrow, To = today; **Apply**. | "To must not be before From"; the numbers do not change. |
| 8 | Click **Clear**. | "All time" and the step 4 values. |
| 9 | Sign out; sign in as REQ-ENG1. Check the header; then type `<URL>/reviews/summary`. | No "My decisions" link. The page shows the message "Requires role REVIEWER" and no numbers. |

## 6. Recording results

For each case please record: case ID, tester name/team, date and time, tested version (from the footer, e.g. `397cf30 · approvalflow-00011-sgx`), inputs used, actual result (what you saw, not a copy of the expected result), PASS / FAIL / BLOCKED (with the reason), and a screenshot ID (e.g. `UAT-09-4`).

| Case | Tester | Date / time | Version | Actual result | Result | Evidence |
|---|---|---|---|---|---|---|
| UAT-01 | | | | | | |
| UAT-02 | | | | | | |
| UAT-03 | | | | | | |
| UAT-04 | | | | | | |
| UAT-05 | | | | | | |
| UAT-06 | | | | | | |
| UAT-07 | | | | | | |
| UAT-08 | | | | | | |
| UAT-09 | | | | | | |
| UAT-10 | | | | | | |
| UAT-11 | | | | | | |
| UAT-12 | | | | | | |

For a FAIL, send a finding with the case and step, expected, actual, severity, and screenshot, **one finding per message**, in the IG group. We copy each one into a GitHub issue on our repository, reply with its link, and send its triage (accepted defect / not a defect / enhancement). Do not put the password in screenshots or findings.

**Re-test:** for every accepted defect we fix, we announce the fix release (tag, commit, revision). Please re-run the failed case on it and record the result with the new version. Your final decision (accept / accept with known issues / not accept) closes the round.

## 7. Timeline (proposal, to confirm in the IG group)

| When | What |
|---|---|
| Thu 11 Dec | Handoff v3 sent; password by private message |
| Fri 12 Dec 12:00 | Execution complete; findings sent |
| Fri 12 Dec 18:00 | Triage results returned |
| Sat 13 Dec 12:00 | Re-test of fixed cases on the announced release; final decision recorded |
