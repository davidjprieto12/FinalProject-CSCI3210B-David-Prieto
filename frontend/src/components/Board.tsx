import { EventCard } from "./EventCard";
import { STATUS_LABELS, STATUS_ORDER } from "../types/status";
import type { EventStatus, HangoutEvent } from "../types/event";

interface BoardProps {
  events: HangoutEvent[];
  canDelete: (event: HangoutEvent) => boolean;
  onDelete: (id: number) => void;
  onStatusChange: (id: number, status: EventStatus) => void;
  statusPendingId?: number;
  deletePendingId?: number;
}

export function Board({
  events, canDelete, onDelete, onStatusChange, statusPendingId, deletePendingId,
}: BoardProps) {
  return (
    <div className="board">
      {STATUS_ORDER.map((status) => {
        const items = events.filter((e) => e.status === status);
        return (
          <section key={status} className={`board-column board-column-${status}`} aria-label={STATUS_LABELS[status]}>
            <h2>
              {STATUS_LABELS[status]} ({items.length})
            </h2>
            <div className="event-card-list">
              {items.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  canDelete={canDelete(event)}
                  onDelete={onDelete}
                  onStatusChange={onStatusChange}
                  statusPending={statusPendingId === event.id}
                  deletePending={deletePendingId === event.id}
                  isDeleting={deletePendingId !== undefined}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}