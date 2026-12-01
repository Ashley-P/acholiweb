import type { FamilyConnection } from '../shared/contracts';
import { useResource } from './api';

export function HenryConnection({ actor, personId, revision }: { actor: string; personId: string; revision: number }) {
  const result = useResource<FamilyConnection>(actor, `/people/${encodeURIComponent(personId)}/connection`, revision, true, false);
  return <section className="henry-connection" aria-label="How you’re related">
    <h2>How you’re related</h2>
    {result.error ? <p role="alert">{result.error}</p> : !result.data ? <p role="status">Finding the recorded connection…</p> : !result.data.path.length ?
      <p>No visible family path connects this person to Henry Otim.</p> : <>
        <strong>{result.data.term || 'Connected through recorded family links'}</strong>
        <ol aria-label="Recorded path from Henry Otim">{result.data.path.map(step =>
          <li key={step.id}>{step.via && <small>{step.via}</small>}<span>{step.displayName}</span></li>
        )}</ol>
      </>}
  </section>;
}
