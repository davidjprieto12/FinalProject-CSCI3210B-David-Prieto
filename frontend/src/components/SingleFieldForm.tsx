import { useState, type SubmitEvent } from "react";
import { FieldError } from "./FieldError";
import { fieldErrorAttributes } from "../utils/errors";

interface SingleFieldFormProps {
  id: string;
  label: string;
  buttonLabel: string;
  placeholder?: string;
  maxLength?: number;
  onSubmit: (value: string) => Promise<boolean>;
  submitting: boolean;
  error: string | null;
  pendingLabel?: string;
}

export function SingleFieldForm({
  id, label, buttonLabel, placeholder, maxLength, onSubmit, submitting, error,
  pendingLabel = "Saving…",
}: SingleFieldFormProps) {
  const [value, setValue] = useState("");

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (await onSubmit(value.trim())) setValue("");
  };

  return (
    <form className="single-field-form" onSubmit={handleSubmit} aria-busy={submitting}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        {...fieldErrorAttributes(id, error)}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => setValue(e.target.value)}
        required
      />
      <FieldError fieldId={id} message={error} />
      <button type="submit" disabled={submitting || value.trim() === ""}>
        {submitting ? pendingLabel : buttonLabel}
      </button>
    </form>
  );
}