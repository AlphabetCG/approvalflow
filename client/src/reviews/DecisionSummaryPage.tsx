// F-09: My decisions, the reviewer's own decision summary (contract F-09 v1.1 UI section, AC-09-8).
// The date range lives in the page URL, like the F-08 filters.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { ApiError, api, errorMessage } from "../api";
import FilterBar, { toQuery, type Filters } from "../requests/FilterBar";
import { formatAmount } from "../requests/format";

interface Summary {
  from: string | null;
  to: string | null;
  approved: number;
  rejected: number;
  returned: number;
  total: number;
  approvedAmount: string;
}

type State = { kind: "loading" } | { kind: "error"; messages: string[] } | { kind: "loaded"; summary: Summary };

// "2026-11-01" → "1 Nov 2026", read as a calendar day (no time zone shift).
const dayFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const day = (value: string) => dayFormat.format(new Date(`${value}T00:00:00Z`));

function rangeText(from: string | null, to: string | null): string {
  if (from && to) return `${day(from)} – ${day(to)}`;
  if (from) return `From ${day(from)}`;
  if (to) return `Until ${day(to)}`;
  return "All time";
}

export default function DecisionSummaryPage() {
  const [params, setParams] = useSearchParams();
  const range: Filters = {};
  if (params.get("from")) range.from = params.get("from")!;
  if (params.get("to")) range.to = params.get("to")!;
  const query = toQuery(range);
  const [loaded, setLoaded] = useState<{ query: string; state: State } | null>(null);
  const [resets, setResets] = useState(0);

  useEffect(() => {
    let active = true;
    api<Summary>(`/api/reviews/summary${query}`)
      .then((summary) => active && setLoaded({ query, state: { kind: "loaded", summary } }))
      .catch((err: unknown) => {
        if (!active) return;
        const messages =
          err instanceof ApiError && err.details?.length ? err.details.map((d) => d.message) : [errorMessage(err)];
        setLoaded({ query, state: { kind: "error", messages } });
      });
    return () => {
      active = false;
    };
  }, [query]);

  const state: State = loaded && loaded.query === query ? loaded.state : { kind: "loading" };

  return (
    <section>
      <h1>My decisions</h1>
      <FilterBar
        key={`${query}#${resets}`}
        initial={range}
        withStatus={false}
        withCategory={false}
        onApply={(next) => setParams(new URLSearchParams(toQuery({ from: next.from, to: next.to })))}
        onClear={() => {
          setResets((n) => n + 1);
          setParams(new URLSearchParams());
        }}
      />
      {state.kind === "loading" && <p role="status">Loading…</p>}
      {state.kind === "error" && (
        <div role="alert">
          {state.messages.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </div>
      )}
      {state.kind === "loaded" && (
        <>
          <p>{rangeText(state.summary.from, state.summary.to)}</p>
          <dl className="summary">
            <dt>Approved</dt>
            <dd>{state.summary.approved}</dd>
            <dt>Rejected</dt>
            <dd>{state.summary.rejected}</dd>
            <dt>Returned</dt>
            <dd>{state.summary.returned}</dd>
            <dt>Total</dt>
            <dd>{state.summary.total}</dd>
            <dt>Amount approved</dt>
            <dd>{formatAmount(state.summary.approvedAmount)} THB</dd>
          </dl>
        </>
      )}
    </section>
  );
}
