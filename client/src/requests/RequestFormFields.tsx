// The four request fields, shared by New request (F-02, F-05 Save draft) and Edit (F-05).
import type { ReactNode } from "react";
import { CATEGORIES, MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH, type Field, type NewRequestForm } from "./validation";

export const EMPTY_FORM: NewRequestForm = { title: "", category: "", amount: "", description: "" };
export const FORM_FIELDS: readonly string[] = ["title", "category", "amount", "description"];

// Label, control and the message beside it; the message is the control's accessible description.
function FieldRow({ id, label, error, children }: { id: Field; label: string; error?: string; children: ReactNode }) {
  return (
    <>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </>
  );
}

export default function RequestFormFields({
  form,
  errors,
  disabled,
  onChange,
}: {
  form: NewRequestForm;
  errors: Partial<Record<Field, string>>;
  disabled: boolean;
  onChange: (form: NewRequestForm) => void;
}) {
  const set = (field: Field) => (e: { target: { value: string } }) => onChange({ ...form, [field]: e.target.value });
  const describe = (field: Field) => ({
    id: field,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });

  return (
    // Locked while saving: a reset after success would otherwise wipe edits made meanwhile.
    <fieldset className="form-fields" disabled={disabled}>
      <FieldRow id="title" label="Title" error={errors.title}>
        <input {...describe("title")} value={form.title} onChange={set("title")} maxLength={MAX_TITLE_LENGTH} required />
      </FieldRow>
      <FieldRow id="category" label="Category" error={errors.category}>
        <select {...describe("category")} value={form.category} onChange={set("category")} required>
          <option value="">Choose…</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </FieldRow>
      <FieldRow id="amount" label="Amount (THB)" error={errors.amount}>
        <input
          {...describe("amount")}
          type="number"
          inputMode="decimal"
          min="0.01"
          max="100000"
          step="0.01"
          value={form.amount}
          onChange={set("amount")}
          required
        />
      </FieldRow>
      <FieldRow id="description" label="Description" error={errors.description}>
        <textarea
          {...describe("description")}
          rows={4}
          value={form.description}
          onChange={set("description")}
          maxLength={MAX_DESCRIPTION_LENGTH}
          required
        />
      </FieldRow>
    </fieldset>
  );
}
