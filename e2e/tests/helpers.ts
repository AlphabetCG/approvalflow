import { expect, type Page } from "@playwright/test";
import { DEMO_USER_PASSWORD } from "../playwright.config";

export async function signIn(page: Page, email: string): Promise<void> {
  await page.goto("/");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(DEMO_USER_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
}

export async function signOut(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
}

export interface RequestInput {
  category?: string;
  amount?: string;
  description?: string;
}

async function fillRequestForm(page: Page, title: string, input: RequestInput): Promise<void> {
  await page.getByRole("link", { name: "New request" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Category").selectOption(input.category ?? "TRAVEL");
  await page.getByLabel("Amount (THB)").fill(input.amount ?? "1250.50");
  await page.getByLabel("Description").fill(input.description ?? "E2E: train tickets to the partner office.");
}

// Saves a draft through the form (F-05) and waits for its detail page.
export async function saveDraft(page: Page, title: string, input: RequestInput = {}): Promise<void> {
  await fillRequestForm(page, title, input);
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("status")).toContainText("Draft saved.");
}

// Submits a request through the form and returns the assigned reviewer's email
// (round-robin, D-01), read from the confirmation.
export async function submitRequest(page: Page, title: string, input: RequestInput = {}): Promise<string> {
  await fillRequestForm(page, title, input);
  await page.getByRole("button", { name: "Submit request" }).click();

  const confirmation = page.getByRole("status").filter({ hasText: "Request submitted" });
  await expect(confirmation).toContainText("Status: SUBMITTED");
  // Greedy, so "rev.eng1@example.com." captures the whole address before the final dot.
  const reviewer = (await confirmation.textContent())?.match(/Reviewer: (\S+@\S+)\./)?.[1];
  expect(reviewer, "reviewer email in the confirmation").toBeTruthy();
  return reviewer!;
}

export const uniqueTitle = (label: string) => `E2E ${label} ${Date.now()}`;
