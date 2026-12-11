import { Link } from "react-router-dom";
import { StatusSelect } from "./StatusSelect";
import type { EventStatus, HangoutEvent } from "../types/event";  
import { displayName } from "../utils/users";

interface EventCardProps {
    event: HangoutEvent;
    canDelete: boolean;
    statusPending: boolean;
    deletePending: boolean;
    isDeleting: boolean;
    onDelete: (id: number) => void;
    onStatusChange: (id: number, status: EventStatus) => void;
}

export function EventCard({
  event, canDelete, statusPending, deletePending, isDeleting, onDelete, onStatusChange,
}: EventCardProps) {
    return (
    <article className="event-card" aria-busy={statusPending || deletePending}>
      <h3>
        <Link to={`/events/${event.id}`}>{event.title}</Link>
      </h3>
      {event.creator && <p>Created by {displayName(event.creator)}</p>}
      <p>{event.starts_at ? new Date(event.starts_at).toLocaleString() : "Date TBD"}</p>
      {event.location && <p>{event.location}</p>}
      <p>{event.going_count} going</p>
      <StatusSelect eventId={event.id} status={event.status} onChange={onStatusChange} disabled={statusPending} />
      {canDelete && (
        <button className="danger-button" type="button" disabled={isDeleting} onClick={() => onDelete(event.id)}>
          {deletePending ? "Deleting…" : "Delete"}
        </button>
      )}
    </article>
  );
}