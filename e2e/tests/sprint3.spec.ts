// Final Delivery journeys (#74), after sprint1/sprint2.spec.ts in file order. E2E-07: two-stage approval (F-07 v1.2, BR-08).
// E2E-08: filters on My requests and the Review queue (F-08 v1.2). E2E-09: My decisions (F-09 v1.1).
import { expect, type Page, test } from "@playwright/test";
import { saveDraft, signIn, signOut, submitRequest, uniqueTitle } from "./helpers";

const NAMES: Record<string, string> = {
  "rev.eng1@example.com": "Chai (Engineering reviewer)",
  "rev.eng2@example.com": "Duangjai (Engineering reviewer)",
};
const BR08_MESSAGE = "Approving a request over 20,000 THB needs a comment of at least 10 characters";

// A calendar day in Asia/Bangkok (UTC+7, no daylight saving), as the date filters read it (D-26).
const bangkokDay = (offsetDays = 0) =>
  new Date(Date.now() + 7 * 3_600_000 + offsetDays * 86_400_000).toISOString().slice(0, 10);

const requestId = (page: Page) => new URL(page.url()).pathname.split("/").pop()!;

// Waits until a filtered list has loaded: a result line or the empty text.
async function listLoaded(page: Page): Promise<void> {
  await expect(page.getByText(/^Results: \d+$|^No requests match these filters\.$/)).toBeVisible();
}

async function openFromQueue(page: Page, title: string): Promise<void> {
  await page.getByRole("link", { name: "Review queue" }).click();
  await page.getByRole("link", { name: title }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
}

test("E2E-07: above 50,000 THB two reviewers approve, each with a comment; the stage-1 reviewer cannot approve again", async ({
  page,
}) => {
  const title = uniqueTitle("two-stage");

  await signIn(page, "req.eng2@example.com");
  const first = await submitRequest(page, title, {
    category: "EQUIPMENT",
    amount: "60000",
    description: "E2E: rack for the test lab.",
  });
  // D-35: the second reviewer is the department's other reviewer (not the requester, not stage 1).
  const second = first === "rev.eng1@example.com" ? "rev.eng2@example.com" : "rev.eng1@example.com";
  await signOut(page);

  // Stage 1: the queue says stage 1; approve without a comment is refused (BR-08), with one it moves on.
  await signIn(page, first);
  await page.getByRole("link", { name: "Review queue" }).click();
  const row = page.getByRole("row").filter({ has: page.getByRole("link", { name: title }) });
  await expect(row.getByRole("cell").last()).toHaveText("1");
  await row.getByRole("link", { name: title }).click();
  await expect(page.getByText("Needs two approvals (above 50,000 THB)")).toBeVisible();
  const details = page.getByRole("region", { name: "Request details" });
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText(BR08_MESSAGE)).toBeVisible();
  await expect(details).toContainText("SUBMITTED");
  await page.getByLabel("Comment or reason").fill("Stage one approved");
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("status")).toContainText(
    `Approved at stage 1. Sent to ${NAMES[second]} for the second approval.`,
  );
  await expect(details).toContainText("SECOND_REVIEW");
  await expect(details.getByText("Second reviewer")).toBeVisible();
  await expect(details.getByText(`${NAMES[second]} (${second})`)).toBeVisible();
  await expect(page.getByRole("region", { name: "Decision" })).toHaveCount(0);

  // The stage-1 reviewer cannot give the second approval, also not through the API (D-37).
  const again = await page.request.post(`/api/requests/${requestId(page)}/approve`, {
    data: { reason: "Approving a second time" },
  });
  expect(again.status()).toBe(403);
  expect((await again.json()).message).toBe("The second approval must come from another reviewer");
  await page.getByRole("link", { name: "Review queue" }).click();
  await expect(page.getByRole("table").or(page.getByText("Nothing to review."))).toBeVisible();
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);
  await signOut(page);

  // Stage 2: only approve and reject; the comment is required again (BR-08 at both stages, D-38).
  await signIn(page, second);
  await page.getByRole("link", { name: "Review queue" }).click();
  await expect(row.getByRole("cell").last()).toHaveText("2");
  await row.getByRole("link", { name: title }).click();
  await expect(page.getByRole("button", { name: "Return" })).toHaveCount(0);
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText(BR08_MESSAGE)).toBeVisible();
  await expect(details).toContainText("SECOND_REVIEW");
  await page.getByLabel("Comment or reason").fill("Final approval OK");
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("status")).toContainText("Request approved.");
  await expect(details).toContainText("APPROVED");

  const items = page.getByRole("region", { name: "History" }).getByRole("listitem");
  await expect(items).toHaveCount(3);
  await expect(items.nth(0)).toContainText("Submitted");
  await expect(items.nth(1)).toContainText("SUBMITTED → SECOND_REVIEW");
  await expect(items.nth(1)).toContainText(`(${first})`);
  await expect(items.nth(1)).toContainText("Comment: Stage one approved");
  await expect(items.nth(2)).toContainText("SECOND_REVIEW → APPROVED");
  await expect(items.nth(2)).toContainText(`(${second})`);
  await expect(items.nth(2)).toContainText("Comment: Final approval OK");
});

test("E2E-08: filter My requests by status, category and Bangkok day; a bad range is refused; the queue filters by category", async ({
  page,
}) => {
  const draft = uniqueTitle("filter draft");
  const supplies = uniqueTitle("filter supplies");
  const travel = uniqueTitle("filter travel");
  const today = bangkokDay();

  await signIn(page, "req.fin1@example.com");
  await saveDraft(page, draft, { category: "OTHER", amount: "100" });
  const reviewer = await submitRequest(page, supplies, { category: "SUPPLIES", amount: "250" });
  await submitRequest(page, travel, { category: "TRAVEL", amount: "300" });
  await page.getByRole("link", { name: "My requests" }).click();

  // Status: only drafts.
  await page.getByLabel("Status").selectOption("DRAFT");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/\/requests\?status=DRAFT$/);
  await listLoaded(page);
  await expect(page.getByRole("link", { name: draft })).toBeVisible();
  await expect(page.getByRole("link", { name: supplies })).toHaveCount(0);
  await expect(page.getByRole("link", { name: travel })).toHaveCount(0);

  // Category: only Supplies.
  await page.getByLabel("Status").selectOption("");
  await page.getByLabel("Category").selectOption("SUPPLIES");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/\/requests\?category=SUPPLIES$/);
  await listLoaded(page);
  await expect(page.getByRole("link", { name: supplies })).toBeVisible();
  await expect(page.getByRole("link", { name: draft })).toHaveCount(0);
  await expect(page.getByRole("link", { name: travel })).toHaveCount(0);

  // Today in Bangkok: both submitted requests, never the draft (D-26, D-27).
  await page.getByLabel("Category").selectOption("");
  await page.getByLabel("From").fill(today);
  await page.getByLabel("To", { exact: true }).fill(today);
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(new RegExp(`\\?from=${today}&to=${today}$`));
  await listLoaded(page);
  await expect(page.getByRole("link", { name: supplies })).toBeVisible();
  await expect(page.getByRole("link", { name: travel })).toBeVisible();
  await expect(page.getByRole("link", { name: draft })).toHaveCount(0);

  // Draft and a date together match nothing.
  await page.getByLabel("Status").selectOption("DRAFT");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/status=DRAFT&from=/);
  await expect(page.getByText("No requests match these filters.")).toBeVisible();

  // From after To: refused beside To, no new query.
  const before = page.url();
  await page.getByLabel("Status").selectOption("");
  await page.getByLabel("From").fill(bangkokDay(1));
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("To must not be before From")).toBeVisible();
  expect(page.url()).toBe(before);

  // Clear: no query, all three back.
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page).toHaveURL(/\/requests$/);
  for (const title of [draft, supplies, travel]) await expect(page.getByRole("link", { name: title })).toBeVisible();
  await signOut(page);

  // Review queue: no Status filter; Category filters the assigned requests.
  await signIn(page, reviewer);
  await page.getByRole("link", { name: "Review queue" }).click();
  await expect(page.getByRole("link", { name: supplies })).toBeVisible();
  await expect(page.getByLabel("Status")).toHaveCount(0);
  await page.getByLabel("Category").selectOption("TRAVEL");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/\/reviews\?category=TRAVEL$/);
  await listLoaded(page);
  await expect(page.getByRole("link", { name: supplies })).toHaveCount(0);
  await page.getByLabel("Category").selectOption("SUPPLIES");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(/\/reviews\?category=SUPPLIES$/);
  await listLoaded(page);
  await expect(page.getByRole("link", { name: supplies })).toBeVisible();
});

test("E2E-09: My decisions counts the reviewer's own approve and reject with the approved amount; requesters get no access", async ({
  page,
}) => {
  const approveTitle = uniqueTitle("summary approve");
  const rejectTitle = uniqueTitle("summary reject");
  const value = (label: string) => page.locator(`dl.summary dt:text-is("${label}") + dd`);
  const cents = (text: string) => Math.round(Number(text.replace(/,|\s*THB$/g, "")) * 100);
  const thb = (c: number) =>
    `${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(c / 100)} THB`;

  // Before: rev.fin2's numbers (earlier journeys may already have decisions).
  await signIn(page, "rev.fin2@example.com");
  await page.getByRole("link", { name: "My decisions" }).click();
  await expect(page.getByText("All time")).toBeVisible();
  const base = {
    approved: Number(await value("Approved").textContent()),
    rejected: Number(await value("Rejected").textContent()),
    returned: Number(await value("Returned").textContent()),
    total: Number(await value("Total").textContent()),
    amount: cents((await value("Amount approved").textContent()) ?? ""),
  };
  await signOut(page);

  // A reviewer's own request always goes to the other reviewer of the department (D-01, BR-01).
  await signIn(page, "rev.fin1@example.com");
  expect(await submitRequest(page, approveTitle, { category: "OTHER", amount: "1000.10" })).toBe("rev.fin2@example.com");
  expect(await submitRequest(page, rejectTitle, { category: "OTHER", amount: "2000" })).toBe("rev.fin2@example.com");
  await signOut(page);

  await signIn(page, "rev.fin2@example.com");
  await openFromQueue(page, approveTitle);
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("status")).toContainText("Request approved.");
  await openFromQueue(page, rejectTitle);
  await page.getByLabel("Comment or reason").fill("Over the budget");
  await page.getByRole("button", { name: "Reject" }).click();
  await expect(page.getByRole("status")).toContainText("Request rejected.");

  // After: +1 approved, +1 rejected, total +2, amount +1,000.10 (D-40, D-42).
  await page.getByRole("link", { name: "My decisions" }).click();
  await expect(page.getByText("All time")).toBeVisible();
  await expect(value("Approved")).toHaveText(String(base.approved + 1));
  await expect(value("Rejected")).toHaveText(String(base.rejected + 1));
  await expect(value("Returned")).toHaveText(String(base.returned));
  await expect(value("Total")).toHaveText(String(base.total + 2));
  await expect(value("Amount approved")).toHaveText(thb(base.amount + 100010));

  // From tomorrow (Bangkok): nothing decided yet, so zeros, not an empty page (D-41).
  await page.getByLabel("From").fill(bangkokDay(1));
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page).toHaveURL(new RegExp(`/reviews/summary\\?from=${bangkokDay(1)}$`));
  await expect(page.getByText(/^From /)).toBeVisible();
  for (const label of ["Approved", "Rejected", "Returned", "Total"]) await expect(value(label)).toHaveText("0");
  await expect(value("Amount approved")).toHaveText("0.00 THB");
  await signOut(page);

  // A requester has no link and the API answers 403 (D-39).
  await signIn(page, "req.fin1@example.com");
  await expect(page.getByRole("link", { name: "My decisions" })).toHaveCount(0);
  const summary = await page.request.get("/api/reviews/summary");
  expect(summary.status()).toBe(403);
});
