// F-03: one request with its history (contract UI section, AC-03-3 to AC-03-5, AC-03-7).
// F-04b: the assigned reviewer of a SUBMITTED request gets the Decision section (F-04 v2, AC-04-11, AC-04-12).
// F-05: the requester of a DRAFT gets Edit and Submit request (F-05 v2, AC-05-12).
// F-06: the requester of a RETURNED request gets Edit and Resubmit (F-06 v1.1, AC-06-11).
// F-07: above 50,000 THB a second reviewer approves in SECOND_REVIEW (F-07 v1.1, AC-07-9).
import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { ApiError, api, errorMessage } from "../api";
import DecisionSection from "./DecisionSection";
import { actionLabel, categoryLabel, formatAmount, formatDateTime, formatLimit } from "./format";
import type { Decision, RequestDetail, UserRef } from "./types";

interface SubmittedDraft {
  status: string;
  reviewer: { id: string; email: string } | null;
}

type State =
  | { kind: "loading" }
  | { kind: "not-found" }
  | { kind: "error"; message: string }
  | { kind: "loaded"; request: RequestDetail };

// Result of the last decision attempt, shown above the details.
type Notice = { kind: "success"; text: string } | { kind: "refused"; text: string } | null;

const person = (u: UserRef) => `${u.name} (${u.email})`;

// An approve comment and a reject reason are both stored in `reason` (D-14).
const reasonLabel = (action: string) => (action === "APPROVE" ? "Comment" : "Reason");

// currentUserId: the signed-in user, to decide whether the Decision section shows (F-04b).
export default function RequestDetailPage({ currentUserId }: { currentUserId: string }) {
  const { id = "" } = useParams();
  const location = useLocation();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [notice, setNotice] = useState<Notice>(null);
  // Bumped to load the request again after the API refused a decision or a submit.
  const [reloads, setReloads] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // A page that navigated here can pass a notice, e.g. "Draft saved." (F-05).
  useEffect(() => {
    const text = (location.state as { notice?: string } | null)?.notice;
    setNotice(text ? { kind: "success", text } : null);
  }, [id, location.key, location.state]);

  useEffect(() => {
    let active = true;
    // A reload keeps the current page on screen until the fresh copy arrives.
    setState((s) => (s.kind === "loaded" && s.request.id === id ? s : { kind: "loading" }));
    api<RequestDetail>(`/api/requests/${encodeURIComponent(id)}`)
      .then((request) => active && setState({ kind: "loaded", request }))
      .catch((err: unknown) => {
        if (!active) return;
        // D-10: "not yours" and "does not exist" look the same.
        if (err instanceof ApiError && err.status === 404) setState({ kind: "not-found" });
        else setState({ kind: "error", message: errorMessage(err) });
      });
    return () => {
      active = false;
    };
  }, [id, reloads]);

  const back = <Link to="/requests">My requests</Link>;

  if (state.kind === "loading") return <p role="status">Loading…</p>;
  if (state.kind === "not-found") {
    return (
      <section>
        {notice?.kind === "refused" && <p role="alert">{notice.text}</p>}
        <p>Request not found.</p>
        <p>{back}</p>
      </section>
    );
  }
  if (state.kind === "error") {
    return (
      <section>
        <p role="alert">{state.message}</p>
        <p>{back}</p>
      </section>
    );
  }

  const r = state.request;
  // F-07 (D-37): the stage-1 reviewer in SUBMITTED, the second reviewer in SECOND_REVIEW.
  const canDecide =
    (r.status === "SUBMITTED" && r.reviewer?.id === currentUserId) ||
    (r.status === "SECOND_REVIEW" && r.secondReviewer?.id === currentUserId);
  // F-05 (D-21) / F-06 (D-32): only the requester may edit or (re)submit; the API checks it again.
  const isOwnEditable = (r.status === "DRAFT" || r.status === "RETURNED") && r.requester.id === currentUserId;
  const resubmit = r.status === "RETURNED";

  async function submitDraft() {
    if (submitting) return;
    setSubmitting(true);
    try {
      const s = await api<SubmittedDraft>(`/api/requests/${encodeURIComponent(r.id)}/submit`, { method: "POST", body: {} });
      const verb = resubmit ? "resubmitted" : "submitted";
      setNotice({ kind: "success", text: `Request ${verb}. Status: ${s.status}. Reviewer: ${s.reviewer?.email}.` });
      // Load the request again for the reviewer's name, the submit time and the new history row.
      setReloads((n) => n + 1);
    } catch (err) {
      refused(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  function applyDecision(d: Decision) {
    const secondReviewer = d.secondReviewer ?? r.secondReviewer ?? null;
    setState({
      kind: "loaded",
      request: { ...r, status: d.status, secondReviewer, history: [...r.history, d.decision] },
    });
    const done: Record<string, string> = { APPROVED: "approved", REJECTED: "rejected", RETURNED: "returned" };
    const text =
      d.status === "SECOND_REVIEW"
        ? `Approved at stage 1. Sent to ${secondReviewer?.name ?? "another reviewer"} for the second approval.`
        : `Request ${done[d.status] ?? d.status}.`;
    setNotice({ kind: "success", text });
  }

  function refused(message: string) {
    setNotice({ kind: "refused", text: message });
    setReloads((n) => n + 1);
  }

  return (
    <article className="request-detail">
      <p className="breadcrumb">← {back}</p>
      <h1>{r.title}</h1>
      {notice?.kind === "success" && (
        <p role="status" className="success">
          {notice.text}
        </p>
      )}
      {notice?.kind === "refused" && <p role="alert">{notice.text}</p>}
      {r.needsSecondApproval && (
        <p className="notice">Needs two approvals (above {formatLimit(r.approvalLimits.secondApproval)} THB)</p>
      )}
      <section aria-label="Request details">
        <dl>
          <dt>Status</dt>
          <dd>
            <span className={`status status-${r.status.toLowerCase()}`}>{r.status}</span>
          </dd>
          <dt>Category</dt>
          <dd>{categoryLabel(r.category)}</dd>
          <dt>Amount (THB)</dt>
          <dd>{formatAmount(r.amount)}</dd>
          <dt>Requester</dt>
          <dd>{person(r.requester)}</dd>
          <dt>Reviewer</dt>
          <dd>{r.reviewer ? person(r.reviewer) : "Not assigned yet"}</dd>
          {r.secondReviewer && (
            <>
              <dt>Second reviewer</dt>
              <dd>{person(r.secondReviewer)}</dd>
            </>
          )}
          <dt>Submitted</dt>
          <dd>
            {r.submittedAt ? <time dateTime={r.submittedAt}>{formatDateTime(r.submittedAt)}</time> : "Not submitted"}
          </dd>
          <dt>Description</dt>
          <dd className="description">{r.description}</dd>
        </dl>
      </section>
      {isOwnEditable && (
        <div className="actions">
          <Link to={`/requests/${r.id}/edit`}>Edit</Link>
          <button type="button" disabled={submitting} onClick={() => void submitDraft()}>
            {resubmit ? "Resubmit" : "Submit request"}
          </button>
        </div>
      )}
      {canDecide && (
        <DecisionSection
          requestId={r.id}
          amount={r.amount}
          commentLimit={r.approvalLimits.approveComment}
          allowReturn={r.status === "SUBMITTED"}
          onDecided={applyDecision}
          onStale={refused}
        />
      )}
      <section aria-labelledby="history-heading">
        <h2 id="history-heading">History</h2>
        {/* role="list": list-style none would otherwise hide the list from Safari/VoiceOver (#81 review). */}
        <ol className="history" role="list">
          {r.history.map((h) => (
            <li key={h.id}>
              <strong>{actionLabel(h.action)}</strong> by {person(h.actor)} ·{" "}
              <span>
                {h.fromStatus ?? "–"} → {h.toStatus}
              </span>{" "}
              · <time dateTime={h.createdAt}>{formatDateTime(h.createdAt)}</time>
              {h.reason && (
                <p className="reason">
                  {reasonLabel(h.action)}: {h.reason}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
