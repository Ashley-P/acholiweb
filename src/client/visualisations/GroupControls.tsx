import { useState } from 'react';
import { responsiveViews, views, type CarriedGroup, type ViewName } from './workspace';

export type Carry = (view: ViewName, mode: CarriedGroup['mode']) => void;

export function ExploreGroup({ view, carry, narrow, empty }: {
  view: ViewName; carry: Carry; narrow?: boolean; empty: boolean;
}) {
  const [destination, setDestination] = useState<ViewName>(view);
  return (
    <details className="explore-group" onKeyDown={(event) => {
      if (event.key !== 'Escape' || !event.currentTarget.open) return;
      event.stopPropagation();
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary')?.focus();
    }}>
      <summary>Explore these people in…</summary>
      <label>
        Destination view
        <select value={destination} onChange={(e) => setDestination(e.target.value as ViewName)}>
          {(narrow ? responsiveViews : views).map((name) => <option key={name}>{name}</option>)}
        </select>
      </label>
      <button disabled={empty} onClick={() => carry(destination, 'highlight')}>Highlight these people</button>
      <button disabled={empty} onClick={() => carry(destination, 'only')}>Show only these people</button>
    </details>
  );
}

export function CarriedStatus({ group, count, inspect, clear }: {
  group: CarriedGroup; count: number; inspect: () => void; clear: () => void;
}) {
  const mode = group.mode === 'highlight' ? 'Highlighted' : 'Showing only';
  return (
    <div className="carried-status" role="group" aria-label="Carried group">
      <button onClick={inspect} aria-label="Inspect carried group" title={group.title}>
        <strong>{mode} · {count.toLocaleString()}</strong> <span>{group.title}</span>
      </button>
      <button onClick={clear}>Clear group</button>
      <small role="status">
        {count === 0
          ? 'No group members available with the current filters and records.'
          : count < group.ids.size
            ? 'Shared filters are hiding some members.'
            : group.lostMembers ? 'Some group members are no longer available.' : ''}
      </small>
    </div>
  );
}
