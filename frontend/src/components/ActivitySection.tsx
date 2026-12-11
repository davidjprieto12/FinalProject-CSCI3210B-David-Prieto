import { useActivity } from "../hooks/useActivity";
import { ActivityTimeline } from "./ActivityTimeline";
import { Spinner } from "./Spinner";

interface ActivitySectionProps {
  eventId: number;
}

export function ActivitySection({ eventId }: ActivitySectionProps) {
  const { data, isLoading, isError } = useActivity(eventId);

  return (
    <section className="activity-section" aria-label="Activity" aria-busy={isLoading}>
      <h2>History</h2>
      {isLoading && <Spinner />}
      {isError && <p id="activity-load-error" role="alert">Couldn't load history.</p>}
      {data && <ActivityTimeline entries={data} />}
    </section>
  );
}