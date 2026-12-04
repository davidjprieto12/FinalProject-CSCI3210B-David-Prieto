import { EMPTY_FILTERS, type EventFilters } from "../types/event";
import { STATUS_LABELS, STATUS_ORDER } from "../types/status";

interface FilterBarProps {
  filters: EventFilters;
  onChange: (filters: EventFilters) => void;
}

export function FilterBar({ filters, onChange }: FilterBarProps) {
  const hasFilters = filters.search !== "" || filters.status !== "";

  return (
    <form className="filter-bar" role="search" onSubmit={(e) => e.preventDefault()}>
      <label className="filter-search-label" htmlFor="event-search">Search</label>
      <input
        className="filter-search-input"
        id="event-search"
        type="search"
        placeholder="Title, description, or place"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
      />

      <label className="filter-status-label" htmlFor="status-filter">Status</label>
      <select
        className="filter-status-select"
        id="status-filter"
        value={filters.status}
        onChange={(e) => {
          const chosen = STATUS_ORDER.find((s) => s === e.target.value);
          onChange({ ...filters, status: chosen ?? "" });
        }}
      >
        <option value="">All statuses</option>
        {STATUS_ORDER.map((s) => (
          <option key={s} value={s}>
            {STATUS_LABELS[s]}
          </option>
        ))}
      </select>

      {hasFilters && (
        <button className="secondary-button" type="button" onClick={() => onChange(EMPTY_FILTERS)}>
          Clear
        </button>
      )}
    </form>
  );
}