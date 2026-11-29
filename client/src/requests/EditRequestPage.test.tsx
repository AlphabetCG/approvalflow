// F-05: editing a draft (contract docs/sprints/sprint-2/F-05.md v2, AC-05-12).
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import EditRequestPage from "./EditRequestPage";

const json = (status: number, body?: unknown) =>
  ({ ok: status < 400, status, statusText: "", json: async () => body ?? {} }) as Response;

const anan = { id: "u1", email: "anan@example.com", name: "Anan" };

const draft = {
  id: "d1",
  title: "Conference travel",
  category: "TRAVEL",
  amount: "1500.00",
  description: "Train tickets to the conference",
  status: "DRAFT",
  submittedAt: null,
  requester: anan,
  reviewer: null,
  history: [],
};

function mockApi(routes: Record<string, Response[]>) {
  const calls: { key: string; body: unknown }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const key = `${init?.method ?? "GET"} ${url}`;
      calls.push({ key, body: init?.body ? JSON.parse(init.body as string) : undefined });
      const queue = routes[key];
      if (!queue?.length) throw new Error(`Unexpected request ${key}`);
      return queue.length > 1 ? queue.shift()! : queue[0];
    }),
  );
  return calls;
}

// Stands in for the detail page: shows where Save changes went and the notice it carried.
function DetailStub() {
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;
  return <p data-testid="detail">{`${location.pathname} ${notice ?? ""}`}</p>;
}

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/requests/d1/edit"]}>
      <Routes>
        <Route path="/requests/:id/edit" element={<EditRequestPage />} />
        <Route path="/requests/:id" element={<DetailStub />} />
      </Routes>
    </MemoryRouter>,
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("EditRequestPage (F-05)", () => {
  // T-05-21 (AC-05-12)
  it("fills the form with the stored values and saves all four fields", async () => {
    const calls = mockApi({
      "GET /api/requests/d1": [json(200, draft)],
      "PATCH /api/requests/d1": [json(200, { ...draft, title: "Workshop travel", history: undefined })],
    });
    renderPage();
    const user = userEvent.setup();

    const title = await screen.findByLabelText("Title");
    expect(title).toHaveValue("Conference travel");
    expect(screen.getByLabelText("Category")).toHaveValue("TRAVEL");
    expect(screen.getByLabelText("Amount (THB)")).toHaveValue(1500);
    expect(screen.getByLabelText("Description")).toHaveValue("Train tickets to the conference");

    await user.clear(title);
    await user.type(title, "Workshop travel");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByTestId("detail")).toHaveTextContent("/requests/d1 Draft saved.");
    expect(calls[1]).toEqual({
      key: "PATCH /api/requests/d1",
      body: { title: "Workshop travel", category: "TRAVEL", amount: 1500, description: "Train tickets to the conference" },
    });
  });

  // T-05-22 (AC-05-12)
  it("shows no form for a request that is not a draft", async () => {
    mockApi({ "GET /api/requests/d1": [json(200, { ...draft, status: "SUBMITTED" })] });
    renderPage();

    // F-06 (D-32) revised the message when RETURNED became editable.
    expect(await screen.findByText("Only a draft or a returned request can be edited.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
  });

  // T-05-22 (AC-05-12)
  it("shows \"Request not found.\" with a link to My requests on 404", async () => {
    mockApi({ "GET /api/requests/d1": [json(404, { error: "NOT_FOUND", message: "Request not found" })] });
    renderPage();

    expect(await screen.findByText("Request not found.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My requests" })).toHaveAttribute("href", "/requests");
    expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
  });
});

// F-06 (contract F-06 v1.1, D-32).
describe("EditRequestPage returned request (F-06)", () => {
  // T-06-18 (AC-06-11)
  it("opens the form for a RETURNED request with the stored values", async () => {
    mockApi({ "GET /api/requests/d1": [json(200, { ...draft, status: "RETURNED" })] });
    renderPage();

    expect(await screen.findByLabelText("Title")).toHaveValue("Conference travel");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
  });
});
