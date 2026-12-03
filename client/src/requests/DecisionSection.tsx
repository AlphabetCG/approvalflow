// F-04b: Approve / Reject on the detail page (contract F-04 v2 UI section, AC-04-11, AC-04-12).
// F-06: a third button Return, with a reason like Reject (D-29, AC-06-11).
// Shown only to the assigned reviewer of a SUBMITTED request; the API enforces the same rules.
import { useState } from "react";
import { ApiError, api, errorMessage } from "../api";
import { formatLimit } from "./format";
import type { Decision } from "./types";

// Same limits and messages as server/src/requests/decision-validation.ts (BR-03, D-14, BR-08).
export const MIN_REJECT_REASON = 10;
export const MAX_REASON = 1000;
// CR-01 (F-04 v4, AC-04-15): approving above the comment limit needs a comment.
// F-04 v5 (D-44, #72): the limit comes from the API (approvalLimits); no copy here.
const highValueMessage = (limit: string) =>
  `Approving a request over ${formatLimit(limit)} THB needs a comment of at least ${MIN_REJECT_REASON} characters`;

// The API sends amounts as "20000.01" (toFixed(2)); compare integer cents, not floats.
function toCents(amount: string): number {
  const [whole, fraction = ""] = amount.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0").slice(0, 2));
}

type Action = "approve" | "reject" | "return";

function check(action: Action, reason: string, highValue: boolean, limit: string): string | null {
  if (reason.length > MAX_REASON) return `Reason must be at most ${MAX_REASON} characters`;
  if (action === "reject" && reason.length < MIN_REJECT_REASON) {
    return `A rejection needs a reason of at least ${MIN_REJECT_REASON} characters`;
  }
  if (action === "return" && reason.length < MIN_REJECT_REASON) {
    return `A return needs a reason of at least ${MIN_REJECT_REASON} characters`;
  }
  if (action === "approve" && highValue && reason.length < MIN_REJECT_REASON) return highValueMessage(limit);
  return null;
}

export default function DecisionSection({
  requestId,
  amount,
  commentLimit,
  allowReturn = true,
  onDecided,
  onStale,
}: {
  requestId: string;
  // The request's amount as the API sends it, e.g. "20000.01" (CR-01).
  amount: string;
  // F-04 v5 (D-44): approvalLimits.approveComment from the same API response.
  commentLimit: string;
  // F-07 (D-37): stage 2 has approve and reject only.
  allowReturn?: boolean;
  onDecided: (decision: Decision) => void;
  // The API refused (403, 404, 409): the page shows the message and reloads the
  // request, because its status changed (this section may then disappear).
  onStale: (message: string) => void;
}) {
  const [text, setText] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  // Errors that leave the request unchanged (network, 5xx); shown here, the user can retry.
  const [error, setError] = useState<string | null>(null);
  const [deciding, setDeciding] = useState(false);
  const highValue = toCents(amount) > toCents(commentLimit);
  // F-07 (D-37): at stage 2 there is no Return, so the hint does not mention it.
  const needReason = allowReturn ? "rejecting or returning" : "rejecting";

  async function decide(action: Action) {
    if (deciding) return;
    setError(null);
    const reason = text.trim();
    const problem = check(action, reason, highValue, commentLimit);
    setFieldError(problem);
    if (problem) return;

    setDeciding(true);
    try {
      const body = reason === "" ? {} : { reason };
      onDecided(await api<Decision>(`/api/requests/${encodeURIComponent(requestId)}/${action}`, { method: "POST", body }));
    } catch (err) {
      const detail = err instanceof ApiError ? err.details?.find((d) => d.field === "reason") : undefined;
      if (detail) {
        setFieldError(detail.message);
      } else if (err instanceof ApiError && [403, 404, 409].includes(err.status)) {
        onStale(err.message);
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setDeciding(false);
    }
  }

  return (
    <section aria-labelledby="decision-heading" className="decision">
      <h2 id="decision-heading">Decision</h2>
      <fieldset className="form-fields" disabled={deciding}>
        <label htmlFor="decision-reason">Comment or reason</label>
        <textarea
          id="decision-reason"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? "decision-reason-error" : "decision-reason-hint"}
        />
        {fieldError ? (
          <p id="decision-reason-error" className="field-error">
            {fieldError}
          </p>
        ) : (
          <p id="decision-reason-hint" className="hint">
            {highValue
              ? `Required when approving a request over ${formatLimit(commentLimit)} THB, and when ${needReason} (${MIN_REJECT_REASON}–${MAX_REASON} characters).`
              : `Optional when approving. Required when ${needReason} (${MIN_REJECT_REASON}–${MAX_REASON} characters).`}
          </p>
        )}
        <div className="actions">
          <button type="button" onClick={() => void decide("approve")}>
            Approve
          </button>
          <button type="button" className="danger" onClick={() => void decide("reject")}>
            Reject
          </button>
          {allowReturn && (
            <button type="button" onClick={() => void decide("return")}>
              Return
            </button>
          )}
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
