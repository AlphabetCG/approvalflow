// F-02: "New request" form (contract UI section, AC-02-9).
// F-05: "Save draft" next to "Submit request" (contract F-05 v2 UI section, AC-05-12).
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ApiError, api, errorMessage } from "../api";
import RequestFormFields, { EMPTY_FORM, FORM_FIELDS } from "./RequestFormFields";
import { validateNewRequest, type Field, type NewRequestForm } from "./validation";

interface SubmittedRequest {
  id: string;
  title: string;
  status: string;
  amount: string;
  reviewer: { id: string; email: string } | null;
}

export default function NewRequestPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState<NewRequestForm>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<SubmittedRequest | null>(null);

  // Submit (F-02) and Save draft (F-05) validate the same way (D-18) and differ in the endpoint.
  async function send(asDraft: boolean) {
    if (submitting) return;
    setError(null);
    setCreated(null);

    const result = validateNewRequest(form);
    if (!result.ok) {
      setFieldErrors(result.errors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);
    try {
      const saved = await api<SubmittedRequest>(asDraft ? "/api/requests/drafts" : "/api/requests", {
        method: "POST",
        body: result.value,
      });
      if (asDraft) {
        navigate(`/requests/${saved.id}`, { state: { notice: "Draft saved." } });
        return;
      }
      setCreated(saved);
      setForm(EMPTY_FORM);
    } catch (err) {
      // Keep what the user typed; show per-field messages when the API sends them.
      const details = err instanceof ApiError ? (err.details ?? []).filter((d) => FORM_FIELDS.includes(d.field)) : [];
      if (details.length > 0) {
        setFieldErrors(Object.fromEntries(details.map((d) => [d.field, d.message])));
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(false);
  }

  return (
    <section className="form-page">
      <h1>New request</h1>
      {created && (
        <p role="status" className="success">
          Request submitted. Status: {created.status}. Reviewer: {created.reviewer?.email}.{" "}
          <Link to={`/requests/${created.id}`}>View request</Link>
        </p>
      )}
      <form onSubmit={onSubmit} noValidate>
        <RequestFormFields form={form} errors={fieldErrors} disabled={submitting} onChange={setForm} />
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="submit" disabled={submitting}>
            Submit request
          </button>
          <button type="button" disabled={submitting} onClick={() => void send(true)}>
            Save draft
          </button>
        </div>
      </form>
    </section>
  );
}
