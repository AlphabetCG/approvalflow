// F-07: two-stage approval on the detail page (contract docs/sprints/sprint-2/F-07.md v1.1, AC-07-6, AC-07-9).
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import RequestDetailPage from "./RequestDetailPage";

const json = (status: number, body?: unknown) =>
  ({ ok: status < 400, status, statusText: "", json: async () => body ?? {} }) as Response;

const anan = { id: "u1", email: "anan@example.com", name: "Anan" };
const chai = { id: "u2", email: "chai@example.com", name: "Chai" };
const duangjai = { id: "u3", email: "duangjai@example.com", name: "Duangjai" };

const entry = (id: string, action: string, fromStatus: string | null, toStatus: string, actor: typeof anan) => ({
  id,
  action,
  fromStatus,
  toStatus,
  reason: action === "SUBMIT" ? null : "Budget line 4.2 agreed",
  createdAt: "2026-11-20T09:00:00.000Z",
  actor,
});

const submitted = {
  id: "r1",
  title: "Lab equipment",
  category: "EQUIPMENT",
  amount: "60000.00",
  approvalLimits: { approveComment: "20000.00", secondApproval: "50000.00" }, // F-04 v5 (D-44): always in the API body
  description: "Oscilloscope for the lab",
  status: "SUBMITTED",
  submittedAt: "2026-11-20T08:00:00.000Z",
  requester: anan,
  reviewer: chai,
  secondReviewer: null,
  needsSecondApproval: true,
  history: [entry("h1", "SUBMIT", null, "SUBMITTED", anan)],
};

const inSecondReview = {
  ...submitted,
  status: "SECOND_REVIEW",
  secondReviewer: duangjai,
  history: [...submitted.history, entry("h2", "APPROVE", "SUBMITTED", "SECOND_REVIEW", chai)],
};

function mockApi(routes: Record<string, Response[]>) {
  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const key = `${init?.method ?? "GET"} ${url}`;
      calls.push(key);
      const queue = routes[key];
      if (!queue?.length) throw new Error(`Unexpected request ${key}`);
      return queue.length > 1 ? queue.shift()! : queue[0];
    }),
  );
  return calls;
}

const renderAs = (currentUserId: string) =>
  render(
    <MemoryRouter initialEntries={["/requests/r1"]}>
      <Routes>
        <Route path="/requests/:id" element={<RequestDetailPage currentUserId={currentUserId} />} />
      </Routes>
    </MemoryRouter>,
  );

const decision = () => screen.queryByRole("region", { name: "Decision" });
const NOTE = "Needs two approvals (above 50,000 THB)";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("RequestDetailPage two-stage approval (F-07)", () => {
  // T-07-12 (AC-07-9)
  it("shows the note, the second reviewer and the Decision section to the second reviewer only", async () => {
    mockApi({ "GET /api/requests/r1": [json(200, inSecondReview)] });
    const view = renderAs(duangjai.id);

    expect(await screen.findByText(NOTE)).toBeInTheDocument();
    expect(screen.getByText("Second reviewer", { selector: "dt" }).nextElementSibling).toHaveTextContent(
      "Duangjai (duangjai@example.com)",
    );
    expect(screen.getByText("SECOND_REVIEW")).toBeInTheDocument();
    expect(decision()).toBeInTheDocument();
    // F-06 + F-07 (D-37): stage 2 has approve and reject only.
    expect(screen.getByRole("button", { name: "Approve" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Return" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Comment or reason")).toHaveAccessibleDescription(
      "Required when approving a request over 20,000 THB, and when rejecting (10–1000 characters).",
    );
    view.unmount();

    for (const user of [chai, anan]) {
      const other = renderAs(user.id);
      expect(await screen.findByText(NOTE)).toBeInTheDocument();
      expect(decision()).not.toBeInTheDocument();
      other.unmount();
    }
  });

  // T-07-13 (AC-07-9)
  it("tells the stage-1 reviewer who makes the second approval", async () => {
    mockApi({
      "GET /api/requests/r1": [json(200, submitted)],
      "POST /api/requests/r1/approve": [
        json(200, {
          id: "r1",
          status: "SECOND_REVIEW",
          secondReviewer: duangjai,
          decision: entry("h2", "APPROVE", "SUBMITTED", "SECOND_REVIEW", chai),
        }),
      ],
    });
    renderAs(chai.id);
    const user = userEvent.setup();
    await screen.findByRole("region", { name: "Decision" });

    await user.type(screen.getByLabelText("Comment or reason"), "Budget line 4.2 agreed");
    await user.click(screen.getByRole("button", { name: "Approve" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Approved at stage 1. Sent to Duangjai for the second approval.",
    );
    expect(decision()).not.toBeInTheDocument();
    expect(screen.getByText("Second reviewer", { selector: "dt" }).nextElementSibling).toHaveTextContent("Duangjai");
  });

  // T-07-15 (AC-07-6, D-36)
  it("shows the D-36 message and keeps the Decision section", async () => {
    mockApi({
      "GET /api/requests/r1": [json(200, submitted)],
      "POST /api/requests/r1/approve": [
        json(409, { error: "CONFLICT", message: "No second reviewer is available in this department" }),
      ],
    });
    renderAs(chai.id);
    const user = userEvent.setup();
    await screen.findByRole("region", { name: "Decision" });

    await user.type(screen.getByLabelText("Comment or reason"), "Budget line 4.2 agreed");
    await user.click(screen.getByRole("button", { name: "Approve" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("No second reviewer is available in this department");
    expect(await screen.findByRole("region", { name: "Decision" })).toBeInTheDocument();
    expect(screen.getByText(NOTE)).toBeInTheDocument();
  });
});
