import { Link, useParams } from "react-router-dom";
import { StatusSelect } from "../components/StatusSelect";
import { RsvpButtons } from "../components/RsvpButtons";
import { CommentSection } from "../components/CommentSection";
import { ActivitySection } from "../components/ActivitySection";
import { useChangeStatus, useEvent, useRsvp } from "../hooks/useEvents";
import { useAuth } from "../hooks/useAuth";
import { useBoard } from "../hooks/useBoards";
import { STATUS_LABELS } from "../types/status";
import { displayName } from "../utils/users";
import { isNotFound } from "../utils/errors";
import { NotFoundPage } from "../pages/NotFoundPage";   
import { Spinner } from "../components/Spinner";

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const eventId = Number(id);
  const { data: event, error, isLoading, isError } = useEvent(eventId);
  const { data: board } = useBoard(event ? event.board : NaN);
  const changeStatus = useChangeStatus();
  const rsvp = useRsvp();
  const { user } = useAuth();

  if (isLoading) return <main id="main-content" tabIndex={-1}><Spinner /></main>;
  if (!Number.isFinite(eventId) || (isError && isNotFound(error))) {
    return <NotFoundPage message="That event doesn't exist." />;
  }
  if (isError || !event) {
    return (
      <main className="event-detail" id="main-content" tabIndex={-1}>
        <p id="event-load-error" role="alert">Couldn't load this event.</p>
        <Link to="/">Back to board</Link>
      </main>
    );
  }

  const canEdit = board?.my_role === "owner" || event.created_by === user?.id;

  return (
    <main className="event-detail" id="main-content" tabIndex={-1}>
      <Link className="event-detail-back-link" to={`/boards/${event.board}`}>← Back to board</Link>
      <h1>{event.title}</h1>
      {canEdit && <Link className="event-edit-link" to={`/events/${event.id}/edit`}>Edit</Link>}
      <section className="event-overview" aria-label="Event details" aria-busy={changeStatus.isPending}>
        {event.creator && <p>Created by {displayName(event.creator)}</p>}
        <p>Status: {STATUS_LABELS[event.status]}</p>
        <StatusSelect
          eventId={event.id}
          status={event.status}
          onChange={(eventId, status) => changeStatus.mutate({ id: eventId, status })}
          disabled={changeStatus.isPending}
        />
        <p>Date &amp; Time: {event.starts_at ? new Date(event.starts_at).toLocaleString() : "TBD"}</p>
        {event.location && <p>Where: {event.location}</p>}
        {event.description && <p>{event.description}</p>}
        {event.max_attendees !== null && <p>Capacity: {event.max_attendees}</p>}
      </section>
      <RsvpButtons
        status={event.status}
        myRsvp={event.my_rsvp}
        goingCount={event.going_count}
        maxAttendees={event.max_attendees}
        onChange={(response) => rsvp.mutate({ id: event.id, response })}
        disabled={rsvp.isPending}
        pendingAction={rsvp.isPending ? (rsvp.variables?.response ?? "clear") : null}
      />
      <CommentSection 
      eventId={event.id} 
      isBoardOwner={board?.my_role === "owner"}
      />
      <ActivitySection eventId={event.id} />
    </main>
  );
}