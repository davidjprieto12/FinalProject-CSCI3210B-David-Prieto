import { useState, type SubmitEvent } from "react";
import type { EventInput } from "../types/event";
import { toLocalInput } from "../utils/dates";
import { fieldErrorAttributes, type FieldErrors } from "../utils/errors";
import { FieldError } from "./FieldError";

interface EventFormProps {
  onSubmit: (data: EventInput) => void;
  submitting: boolean;
  fieldErrors: FieldErrors;
  submitLabel?: string;
  initialValues?: EventInput;
}

export function EventForm({ 
  onSubmit, submitting, fieldErrors, submitLabel = "Save", initialValues, 
}: EventFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [description, setDescription] = useState(initialValues?.description ?? "");
  const [location, setLocation] = useState(initialValues?.location ?? "");
  const [startsAt, setStartsAt] = useState(toLocalInput(initialValues?.starts_at ?? null));
  const [maxAttendees, setMaxAttendees] = useState(
    initialValues?.max_attendees?.toString() ?? ""
  );

  const showErrors = (name: string, fieldId: string) => (
    <FieldError fieldId={fieldId} message={fieldErrors[name]} />
  );

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit({
      title,
      description,
      location,
      // datetime-local gives "2026-11-14T19:00"; Django wants a full ISO string
      starts_at: startsAt ? new Date(startsAt).toISOString() : null,
      max_attendees: maxAttendees === "" ? null : Number(maxAttendees),
    });
  };

  return (
    <form className="event-form" onSubmit={handleSubmit} aria-busy={submitting}>
      <label htmlFor="title">Title</label>
      <input id="title" {...fieldErrorAttributes("title", fieldErrors.title)} value={title} onChange={(e) => setTitle(e.target.value)} required />
      {showErrors("title", "title")}

      <label htmlFor="description">Description</label>
      <textarea id="description" {...fieldErrorAttributes("description", fieldErrors.description)} value={description} onChange={(e) => setDescription(e.target.value)} />
      {showErrors("description", "description")}

      <label htmlFor="location">Location</label>
      <input id="location" {...fieldErrorAttributes("location", fieldErrors.location)} value={location} onChange={(e) => setLocation(e.target.value)} />
      {showErrors("location", "location")}

      <label htmlFor="startsAt">Date and time (optional)</label>
      <input id="startsAt" {...fieldErrorAttributes("startsAt", fieldErrors.starts_at)} type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
      {showErrors("starts_at", "startsAt")}

      <label htmlFor="maxAttendees">Max attendees (optional)</label>
      <input id="maxAttendees" {...fieldErrorAttributes("maxAttendees", fieldErrors.max_attendees)} type="number" value={maxAttendees} onChange={(e) => setMaxAttendees(e.target.value)} />
      {showErrors("max_attendees", "maxAttendees")}

      <button type="submit" disabled={submitting}>{submitting ? "Saving…" : submitLabel}</button>
    </form>
  );
}