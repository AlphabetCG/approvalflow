// F-05: edit a draft (contract F-05 v2 UI section, AC-05-12); F-06: also a RETURNED request (D-32).
// The API enforces BR-05
// and D-21; this page only mirrors them.
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError, api, errorMessage } from "../api";
import RequestFormFields, { FORM_FIELDS } from "./RequestFormFields";
import type { RequestDetail } from "./types";
import { validateNewRequest, type Field, type NewRequestForm } from "./validation";

type State =
  | { kind: "loading" }
  | { kind: "not-found" }
  | { kind: "not-editable" }
  | { kind: "error"; message: string }
  | { kind: "editing" };

const NOT_EDITABLE = "Only a draft or a returned request can be edited.";

export default function EditRequestPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [form, setForm] = useState<NewRequestForm | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // "Draft saved." for a draft (F-05), "Changes saved." for a returned request (F-06).
  const [savedText, setSavedText] = useState("Draft saved.");

  useEffect(() => {
    let active = true;
    setState({ kind: "loading" });
    api<RequestDetail>(`/api/requests/${encodeURIComponent(id)}`)
      .then((r) => {
        if (!active) return;
        if (r.status !== "DRAFT" && r.status !== "RETURNED") return setState({ kind: "not-editable" });
        setForm({ title: r.title, category: r.category, amount: r.amount, description: r.description });
        setSavedText(r.status === "RETURNED" ? "Changes saved." : "Draft saved.");
        setState({ kind: "editing" });
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) setState({ kind: "not-found" });
        else setState({ kind: "error", message: errorMessage(err) });
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving || !form) return;
    setError(null);
    const result = validateNewRequest(form);
    if (!result.ok) {
      setFieldErrors(result.errors);
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      // D-20: the body always carries all four fields.
      await api(`/api/requests/${encodeURIComponent(id)}`, { method: "PATCH", body: result.value });
      navigate(`/requests/${id}`, { state: { notice: savedText } });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) return setState({ kind: "not-editable" });
      if (err instanceof ApiError && err.status === 404) return setState({ kind: "not-found" });
      const details = err instanceof ApiError ? (err.details ?? []).filter((d) => FORM_FIELDS.includes(d.field)) : [];
      if (details.length > 0) setFieldErrors(Object.fromEntries(details.map((d) => [d.field, d.message])));
      else setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const back = <Link to="/requests">My requests</Link>;

  if (state.kind === "loading") return <p role="status">Loading…</p>;
  if (state.kind === "not-found") {
    return (
      <section>
        <p>Request not found.</p>
        <p>{back}</p>
      </section>
    );
  }
  if (state.kind === "not-editable") {
    return (
      <section>
        <p role="alert">{NOT_EDITABLE}</p>
        <p>
          <Link to={`/requests/${id}`}>Back to the request</Link> · {back}
        </p>
      </section>
    );
  }
  if (state.kind === "error" || !form) {
    return (
      <section>
        <p role="alert">{state.kind === "error" ? state.message : NOT_EDITABLE}</p>
        <p>{back}</p>
      </section>
    );
  }

  return (
    <section className="form-page">
      <h1>Edit request</h1>
      <form onSubmit={onSubmit} noValidate>
        <RequestFormFields form={form} errors={fieldErrors} disabled={saving} onChange={setForm} />
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          <button type="submit" disabled={saving}>
            Save changes
          </button>
          <Link to={`/requests/${id}`}>Cancel</Link>
        </div>
      </form>
    </section>
  );
}
