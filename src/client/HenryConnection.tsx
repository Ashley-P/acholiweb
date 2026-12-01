import type { FamilyConnection } from '../shared/contracts';
import { useResource } from './api';

export function HenryConnection({ actor, personId, revision, fromHenry, openRoute }: {
  actor: string; personId: string; revision: number; fromHenry: boolean;
  openRoute?: (path: FamilyConnection['path']) => void;
}) {
  const result = useResource<FamilyConnection>(actor, `/people/${encodeURIComponent(personId)}/connection`, revision, true, false);
  const { data } = result;
  const heading = fromHenry ? 'How you’re related' : 'Relationship to Henry Otim';
  return <section className="henry-connection" aria-label={heading}>
    <h2>{heading}</h2>
    {result.error ? <p role="alert">{result.error}</p> : !data ? <p role="status">Finding the recorded connection…</p> : !data.path.length ?
      <p>No visible family path connects this person to Henry Otim.</p> : <>
        <strong>{!fromHenry && data.term === 'You' ? 'Starting person' : data.term || 'Connected through recorded family links'}</strong>
        <ol aria-label="Recorded path from Henry Otim">{data.path.map(step =>
          <li key={step.id}>{step.via && <small>{step.via}</small>}<span>{step.displayName}</span></li>
        )}</ol>
        {openRoute && data.path.length > 1 && <button type="button" className="button secondary"
          onClick={() => openRoute(data.path)}>
          Show relationship in Family Explorer
        </button>}
      </>}
  </section>;
}
