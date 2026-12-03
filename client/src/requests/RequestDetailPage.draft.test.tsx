// F-05: a draft on the detail page (contract docs/sprints/sprint-2/F-05.md v2, AC-05-12).
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import RequestDetailPage from "./RequestDetailPage";

const json = (status: number, body?: unknown) =>
  ({ ok: status < 400, status, statusText: "", json: async () => body ?? {} }) as Response;

const anan = { id: "u1", email: "anan@example.com", name: "Anan" };
const chai = { id: "u2", email: "chai@example.com", name: "Chai" };

const createEntry = {
  id: "h1",
  action: "CREATE_DRAFT",
  fromStatus: null,
  toStatus: "DRAFT",
  reason: null,
  createdAt: "2026-11-29T09:00:00.000Z",
  actor: anan,
};

const draft = {
  id: "d1",
  title: "Conference travel",
  category: "TRAVEL",
  amount: "1500.00",
  approvalLimits: { approveComment: "20000.00", secondApproval: "50000.00" }, // F-04 v5 (D-44): always in the API body
  description: "Train tickets to the conference",
  status: "DRAFT",
  submittedAt: null,
  requester: anan,
  reviewer: null,
  history: [createEntry],
};

const submitted = {
  ...draft,
  status: "SUBMITTED",
  submittedAt: "2026-11-29T10:00:00.000Z",
  reviewer: chai,
  history: [
    createEntry,
    {
      id: "h2",
      action: "SUBMIT",
      fromStatus: "DRAFT",
      toStatus: "SUBMITTED",
      reason: null,
      createdAt: "2026-11-29T10:00:00.000Z",
      actor: anan,
    },
  ],
};

// Route fetch calls by "METHOD path" to queued responses (the last one repeats).
function mockApi(routes: Record<string, (Response | Promise<Response>)[]>) {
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
    <MemoryRouter initialEntries={["/requests/d1"]}>
      <Routes>
        <Route path="/requests/:id" element={<RequestDetailPage currentUserId={currentUserId} />} />
      </Routes>
    </MemoryRouter>,
  );

const details = () => screen.getByRole("region", { name: "Request details" });
const submitButton = () => screen.queryByRole("button", { name: "Submit request" });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("RequestDetailPage drafts (F-05)", () => {
  // T-05-19 (AC-05-12)
  it("shows Edit and Submit request to the requester of a draft, without a reviewer", async () => {
    mockApi({ "GET /api/requests/d1": [json(200, draft)] });
    renderAs(anan.id);

    expect(await screen.findByRole("link", { name: "Edit" })).toHaveAttribute("href", "/requests/d1/edit");
    expect(submitButton()).toBeEnabled();
    expect(details()).toHaveTextContent("Not assigned yet");
    expect(details()).toHaveTextContent("Not submitted");
    expect(within(screen.getByRole("region", { name: "History" })).getByRole("listitem")).toHaveTextContent(
      "Created as draft",
    );
  });

  // T-05-19 (AC-05-12)
  it("shows neither button to anyone else", async () => {
    mockApi({ "GET /api/requests/d1": [json(200, draft)] });
    renderAs(chai.id);

    expect(await screen.findByRole("heading", { name: "Conference travel" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
    expect(submitButton()).not.toBeInTheDocument();
  });

  // T-05-20 (AC-05-12)
  it("submits the draft and shows the new status and reviewer", async () => {
    const calls = mockApi({
      "GET /api/requests/d1": [json(200, draft), json(200, submitted)],
      "POST /api/requests/d1/submit": [
        json(200, { ...submitted, history: undefined, reviewer: { id: chai.id, email: chai.email } }),
      ],
    });
    renderAs(anan.id);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Submit request" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Request submitted. Status: SUBMITTED. Reviewer: chai@example.com.",
    );
    expect(await within(details()).findByText("SUBMITTED")).toBeInTheDocument();
    expect(details()).toHaveTextContent("Chai (chai@example.com)");
    expect(within(screen.getByRole("region", { name: "History" })).getAllByRole("listitem")).toHaveLength(2);
    expect(submitButton()).not.toBeInTheDocument();
    expect(calls).toEqual(["GET /api/requests/d1", "POST /api/requests/d1/submit", "GET /api/requests/d1"]);
  });

  // T-05-20 (AC-05-12)
  it("shows a 409 in an alert and loads the request again", async () => {
    const calls = mockApi({
      "GET /api/requests/d1": [json(200, draft), json(200, submitted)],
      "POST /api/requests/d1/submit": [
        json(409, { error: "CONFLICT", message: "No reviewer is available in your department" }),
      ],
    });
    renderAs(anan.id);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Submit request" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("No reviewer is available in your department");
    expect(await within(details()).findByText("SUBMITTED")).toBeInTheDocument();
    expect(calls).toEqual(["GET /api/requests/d1", "POST /api/requests/d1/submit", "GET /api/requests/d1"]);
  });
});

// F-06: a RETURNED request on the detail page (contract F-06 v1.1, AC-06-11).
describe("RequestDetailPage returned request (F-06)", () => {
  const returnEntry = {
    id: "h3",
    action: "RETURN",
    fromStatus: "SUBMITTED",
    toStatus: "RETURNED",
    reason: "Please attach the receipt",
    createdAt: "2026-11-29T11:00:00.000Z",
    actor: chai,
  };
  const returned = { ...submitted, status: "RETURNED", history: [...submitted.history, returnEntry] };
  const resubmitted = {
    ...submitted,
    history: [
      ...returned.history,
      { ...returnEntry, id: "h4", action: "RESUBMIT", fromStatus: "RETURNED", toStatus: "SUBMITTED", reason: null, actor: anan },
    ],
  };

  // T-06-16 (AC-06-11)
  it("shows Edit and Resubmit to the requester, and neither (nor a Decision section) to the reviewer", async () => {
    mockApi({ "GET /api/requests/d1": [json(200, returned)] });
    const { unmount } = renderAs(anan.id);

    expect(await screen.findByRole("link", { name: "Edit" })).toHaveAttribute("href", "/requests/d1/edit");
    expect(screen.getByRole("button", { name: "Resubmit" })).toBeEnabled();
    expect(screen.getByRole("region", { name: "History" })).toHaveTextContent("Reason: Please attach the receipt");
    unmount();

    renderAs(chai.id);
    expect(await screen.findByRole("heading", { name: "Conference travel" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Resubmit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Decision" })).not.toBeInTheDocument();
  });

  // T-06-17 (AC-06-11)
  it("resubmits and shows SUBMITTED without a page reload", async () => {
    const calls = mockApi({
      "GET /api/requests/d1": [json(200, returned), json(200, resubmitted)],
      "POST /api/requests/d1/submit": [
        json(200, { ...resubmitted, history: undefined, reviewer: { id: chai.id, email: chai.email } }),
      ],
    });
    renderAs(anan.id);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Resubmit" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Request resubmitted. Status: SUBMITTED. Reviewer: chai@example.com.",
    );
    expect(await within(details()).findByText("SUBMITTED")).toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "History" })).getAllByRole("listitem")).toHaveLength(4);
    expect(calls).toEqual(["GET /api/requests/d1", "POST /api/requests/d1/submit", "GET /api/requests/d1"]);
  });

  // T-06-17 (AC-06-11)
  it("shows a 409 on resubmit and loads the request again", async () => {
    const calls = mockApi({
      "GET /api/requests/d1": [json(200, returned), json(200, resubmitted)],
      "POST /api/requests/d1/submit": [json(409, { error: "CONFLICT", message: "This request is already SUBMITTED" })],
    });
    renderAs(anan.id);
    const user = userEvent.setup();

    await user.click(await screen.findByRole("button", { name: "Resubmit" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("This request is already SUBMITTED");
    expect(calls).toEqual(["GET /api/requests/d1", "POST /api/requests/d1/submit", "GET /api/requests/d1"]);
  });
});
