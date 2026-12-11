import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { EventForm } from "../components/EventForm";
import { useAuth } from "../hooks/useAuth";
import { useEvent, useUpdateEvent } from "../hooks/useEvents";
import { useBoard } from "../hooks/useBoards";
import type { EventInput } from "../types/event";
import { parseApiError, type FieldErrors, isNotFound } from "../utils/errors";
import { NotFoundPage } from "../pages/NotFoundPage";
import { Spinner } from "../components/Spinner";

export function EditEventPage() {
  const { id } = useParams<{ id: string }>();
  const eventId = Number(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: event, error, isLoading, isError } = useEvent(eventId);
  const { data: board, isLoading: boardLoading } = useBoard(event ? event.board : NaN);
  const updateEvent = useUpdateEvent();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  if (isLoading || boardLoading) return <main id="main-content" tabIndex={-1}><Spinner /></main>;
  if (!Number.isFinite(eventId) || (isError && isNotFound(error))) {
    return <NotFoundPage message="That event doesn't exist." />;
  }
  if (isError || !event) {
    return (
      <main id="main-content" tabIndex={-1}>
        <p id="event-load-error" role="alert">Couldn't load this event.</p>
        <Link to="/">Back to board</Link>
      </main>
    );
  }

  const canEdit = board?.my_role === "owner" || event.created_by === user?.id;
  if (!canEdit) {
    return (
      <main id="main-content" tabIndex={-1}>
        <p id="event-permission-error" role="alert">Only the creator or a board owner can edit this event.</p>
        <Link to={`/events/${event.id}`}>Back to event</Link>
      </main>
    );
  }

  const initialValues: EventInput = {
    title: event.title,
    description: event.description,
    location: event.location,
    starts_at: event.starts_at,
    max_attendees: event.max_attendees,
  };

  const handleSubmit = (data: EventInput) => {
    setFieldErrors({});
    updateEvent.mutate(
      { id: event.id, data },
      {
        onSuccess: () => navigate(`/events/${event.id}`),
        onError: (error) => setFieldErrors(parseApiError(error).fields),
      }
    );
  };

  return (
    <main id="main-content" tabIndex={-1}>
      <h1>Edit event</h1>
      <Link to={`/events/${event.id}`}>Cancel</Link>
      <EventForm
        onSubmit={handleSubmit}
        submitting={updateEvent.isPending}
        fieldErrors={fieldErrors}
        submitLabel="Save changes"
        initialValues={initialValues}
      />
    </main>
  );
}