// F-09: My decisions page (contract docs/sprints/sprint-3/F-09.md v1.1, AC-09-8).
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import DecisionSummaryPage from "./DecisionSummaryPage";

const json = (status: number, body?: unknown) =>
  ({ ok: status < 400, status, statusText: "", json: async () => body ?? {} }) as Response;

function mockApi(answer: (url: string) => Response) {
  const urls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      urls.push(url);
      return answer(url);
    }),
  );
  return urls;
}

const summary = {
  from: "2026-11-01",
  to: "2026-11-30",
  approved: 2,
  rejected: 1,
  returned: 0,
  total: 3,
  approvedAmount: "21500.50",
};

const renderAt = (entry: string) =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <DecisionSummaryPage />
    </MemoryRouter>,
  );

// The <dd> that follows the <dt> with this text.
const value = (term: string) => screen.getByText(term, { selector: "dt" }).nextElementSibling;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DecisionSummaryPage (F-09)", () => {
  // T-09-08 (AC-09-8)
  it("shows my counts and the approved amount for the range in the URL", async () => {
    const urls = mockApi(() => json(200, summary));
    renderAt("/reviews/summary?from=2026-11-01&to=2026-11-30");

    expect(await screen.findByRole("heading", { name: "My decisions" })).toBeInTheDocument();
    expect(await screen.findByText("Approved", { selector: "dt" })).toBeInTheDocument();
    expect(value("Approved")).toHaveTextContent(/^2$/);
    expect(value("Rejected")).toHaveTextContent(/^1$/);
    expect(value("Returned")).toHaveTextContent(/^0$/);
    expect(value("Total")).toHaveTextContent(/^3$/);
    expect(value("Amount approved")).toHaveTextContent("21,500.50 THB");
    expect(screen.getByText("1 Nov 2026 – 30 Nov 2026")).toBeInTheDocument();
    expect(screen.getByLabelText("From")).toHaveValue("2026-11-01");
    expect(urls).toEqual(["/api/reviews/summary?from=2026-11-01&to=2026-11-30"]);
  });

  // T-09-08 (AC-09-8): no dates = all time; Apply puts the range in the query.
  it("starts with all time and applies a range", async () => {
    const urls = mockApi(() => json(200, { ...summary, from: null, to: null }));
    renderAt("/reviews/summary");

    expect(await screen.findByText("All time")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-11-01" } });
    await userEvent.setup().click(screen.getByRole("button", { name: "Apply" }));

    await screen.findByText("Approved", { selector: "dt" });
    expect(urls).toEqual(["/api/reviews/summary", "/api/reviews/summary?from=2026-11-01"]);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument(); // no status or category
  });

  // T-09-09 (AC-09-8)
  it("refuses From after To without calling the API", async () => {
    const urls = mockApi(() => json(200, { ...summary, from: null, to: null }));
    renderAt("/reviews/summary");
    await screen.findByText("Approved", { selector: "dt" });

    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-11-21" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-11-20" } });
    await userEvent.setup().click(screen.getByRole("button", { name: "Apply" }));

    expect(screen.getByLabelText("To")).toHaveAccessibleDescription("To must not be before From");
    expect(urls).toEqual(["/api/reviews/summary"]);
  });

  // T-09-10 (AC-09-8)
  it("shows the messages of a 400", async () => {
    mockApi(() =>
      json(400, {
        error: "VALIDATION_ERROR",
        message: "From must be a date (YYYY-MM-DD)",
        details: [{ field: "from", message: "From must be a date (YYYY-MM-DD)" }],
      }),
    );
    renderAt("/reviews/summary?from=2026-13-01");

    expect(await screen.findByRole("alert")).toHaveTextContent("From must be a date (YYYY-MM-DD)");
    expect(screen.queryByText("Approved", { selector: "dt" })).not.toBeInTheDocument();
  });
});
