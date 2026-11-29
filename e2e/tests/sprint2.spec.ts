// Sprint 2 journeys. E2E-05: drafts (F-05 v2). E2E-06: return and resubmit (F-06 v1.1).
import { expect, test } from "@playwright/test";
import { signIn, signOut, submitRequest, uniqueTitle } from "./helpers";

const REQUESTER = "req.eng1@example.com";
const OTHER_REVIEWER = "rev.eng1@example.com";

test("E2E-05: save a draft, edit it, nobody else sees it, submit it to a reviewer", async ({ page }) => {
  const title = uniqueTitle("draft");

  // Save draft.
  await signIn(page, REQUESTER);
  await page.getByRole("link", { name: "New request" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Category").selectOption("TRAVEL");
  await page.getByLabel("Amount (THB)").fill("800.00");
  await page.getByLabel("Description").fill("E2E: draft for the partner visit.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved.");
  const details = page.getByRole("region", { name: "Request details" });
  await expect(details).toContainText("DRAFT");
  await expect(details).toContainText("Not assigned yet");
  const draftUrl = page.url();

  // Edit: still a draft, no new history row.
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Amount (THB)").fill("950.00");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved.");
  await expect(details).toContainText("950.00");
  await expect(details).toContainText("DRAFT");
  const history = page.getByRole("region", { name: "History" });
  await expect(history.getByRole("listitem")).toHaveCount(1);
  await expect(history).toContainText("Created as draft");
  await signOut(page);

  // Before the submit no reviewer can open it (D-21).
  await signIn(page, OTHER_REVIEWER);
  await page.goto(draftUrl);
  await expect(page.getByText("Request not found.")).toBeVisible();
  await signOut(page);

  // Submit: a reviewer is assigned now (D-19).
  await signIn(page, REQUESTER);
  await page.goto(draftUrl);
  await page.getByRole("button", { name: "Submit request" }).click();
  const confirmation = page.getByRole("status").filter({ hasText: "Request submitted" });
  await expect(confirmation).toContainText("Status: SUBMITTED");
  const reviewer = (await confirmation.textContent())?.match(/Reviewer: (\S+@\S+)\./)?.[1];
  expect(reviewer).toMatch(/^rev\.eng\d@example\.com$/);
  await expect(details).toContainText("SUBMITTED");
  await expect(history.getByRole("listitem")).toHaveCount(2);
  await expect(history.getByRole("listitem").nth(0)).toContainText("Created as draft");
  await expect(history.getByRole("listitem").nth(1)).toContainText("Submitted");
  await signOut(page);

  // The assigned reviewer now has it in the queue.
  await signIn(page, reviewer!);
  await page.getByRole("link", { name: "Review queue" }).click();
  await expect(page.getByRole("link", { name: title })).toBeVisible();
});

test("E2E-06: a short return reason is refused, the requester edits and resubmits, the same reviewer approves", async ({
  page,
}) => {
  const title = uniqueTitle("return");
  const reason = "Please add the train times.";

  await signIn(page, REQUESTER);
  const reviewer = await submitRequest(page, title);
  await signOut(page);

  // Return: a 5-character reason is refused beside the field, a valid one returns it.
  await signIn(page, reviewer);
  await page.getByRole("link", { name: "Review queue" }).click();
  await page.getByRole("link", { name: title }).click();
  const field = page.getByLabel("Comment or reason");
  await field.fill("short");
  await page.getByRole("button", { name: "Return" }).click();
  await expect(page.getByText("A return needs a reason of at least 10 characters")).toBeVisible();
  await expect(page.getByRole("region", { name: "Request details" })).toContainText("SUBMITTED");
  await field.fill(reason);
  await page.getByRole("button", { name: "Return" }).click();
  await expect(page.getByText("Request returned.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Request details" })).toContainText("RETURNED");
  await page.getByRole("link", { name: "Review queue" }).click();
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);
  await signOut(page);

  // The requester reads the reason, edits and resubmits.
  await signIn(page, REQUESTER);
  await page.getByRole("link", { name: "My requests" }).click();
  await page.getByRole("link", { name: title }).click();
  const history = page.getByRole("region", { name: "History" });
  await expect(history).toContainText(`Reason: ${reason}`);
  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Description").fill("E2E: train tickets, 08:10 out and 17:40 back.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText("Changes saved.");
  await expect(page.getByRole("region", { name: "Request details" })).toContainText("RETURNED");
  await page.getByRole("button", { name: "Resubmit" }).click();
  const confirmation = page.getByRole("status").filter({ hasText: "Request resubmitted" });
  await expect(confirmation).toContainText(`Status: SUBMITTED. Reviewer: ${reviewer}.`);
  await signOut(page);

  // The same reviewer has it back and approves.
  await signIn(page, reviewer);
  await page.getByRole("link", { name: "Review queue" }).click();
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Request approved.")).toBeVisible();
  const items = page.getByRole("region", { name: "History" }).getByRole("listitem");
  await expect(items).toHaveCount(4);
  await expect(items.nth(0)).toContainText("Submitted");
  await expect(items.nth(1)).toContainText("Returned");
  await expect(items.nth(1)).toContainText(`Reason: ${reason}`);
  await expect(items.nth(2)).toContainText("Resubmitted");
  await expect(items.nth(3)).toContainText("Approved");
});
