import { useState } from 'react';
import type { Family, FamilyConnection, Person } from '../shared/contracts';
import { request, useResource } from './api';
import { Avatar, Badge, Empty, State } from './ui';
import type { PageProps, PlaceFacet } from './types';
import { HenryConnection } from './HenryConnection';
import { InlinePersonEditor } from './InlinePersonEditor';
import { Associations } from './Associations';

type OpenRoute = (path: FamilyConnection['path']) => void;

export function People(props: PageProps & { personId?: string; openRoute?: OpenRoute; query: string; setQuery: (query: string) => void; backLabel?: string; back: () => void; facet?: PlaceFacet; clearFacet: () => void }) {
  const { personId, actor, revision, query, setQuery, edit } = props;
  const [limit, setLimit] = useState(30);
  const [onlyOwned, setOnlyOwned] = useState(false);
  const people = useResource<Person[]>(actor, `/people?q=${encodeURIComponent(query)}`, revision);
  if (personId) return <Profile {...props} personId={personId} />;
  const rows = (people.data || []).filter(person => (!onlyOwned || person.canEdit) && (!props.facet || (!person.identityHidden && (person[props.facet.field] || 'Not recorded') === props.facet.value)));
  return <>
    <div className="page-heading"><div><span className="eyebrow">OUR SHARED REGISTRY</span><h1>People & families</h1><p>Each person has one shared record. Follow their connections to explore a family.</p></div><button className="button primary" onClick={() => edit({ kind: 'person' })}>＋ Add person</button></div>
    <div className="toolbar"><label className="search-field"><span aria-hidden="true">⌕</span><span className="sr-only">Search people</span><input type="search" aria-label="Search people" placeholder="Search by name, place or skill…" value={query} onChange={event => { setQuery(event.target.value); setLimit(30); }} /></label><label className="checkbox"><input type="checkbox" checked={onlyOwned} onChange={event => { setOnlyOwned(event.target.checked); setLimit(30); }} /> Records I can edit</label></div>
    {props.facet && <div className="active-facet"><span>{props.facet.field === 'residence' ? 'Current residence' : 'Ancestral / home area'}: <b>{props.facet.value}</b></span><button className="text-button" onClick={props.clearFacet} aria-label="Clear place filter">Clear filter ×</button></div>}
    <State loading={people.loading} error={people.error}>
      <div className="results-heading"><span><b>{rows.length}</b> {rows.length === 1 ? 'person' : 'people'} {query ? `matching “${query}”` : 'in this view'}</span><small>Protected identities appear anonymously</small></div>
      {rows.length ? <><div className="person-grid">{rows.slice(0, limit).map(person => <button className="person-card" key={person.id} onClick={() => props.openPerson(person.id)}><div className="person-card-top"><Avatar name={person.displayName} private={person.identityHidden} /><span className="card-arrow" aria-hidden="true">↗</span></div><h2>{person.displayName}</h2><small className="record-number">{person.id}</small><p>{person.identityHidden ? 'Identity shared by permission' : person.residence || 'Residence not recorded'}</p><div className="person-card-bottom"><Badge tone={person.accountId ? 'green' : 'muted'}>{person.accountId ? 'Member account' : 'Person-only record'}</Badge>{person.canEdit && <span className="editable-label">Can edit</span>}</div></button>)}</div>{rows.length > limit && <div className="load-more"><button className="button secondary" onClick={() => setLimit(value => value + 30)}>Show more people <span aria-hidden="true">↓</span></button><p>Showing {Math.min(limit, rows.length)} of {rows.length}</p></div>}</> : <Empty>No matching people. Try a different spelling or clear your filters.</Empty>}
    </State>
  </>;
}

export function Profile(props: PageProps & { personId: string; openRoute?: OpenRoute; backLabel?: string; back: () => void }) {
  const { actor, revision, personId, bootstrap, edit, openPerson, changed } = props;
  const personState = useResource<Person>(actor, `/people/${personId}`, revision);
  const familyState = useResource<Family>(actor, `/family/${personId}`, revision);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState(false);
  const person = personState.data;
  async function endRelationship(id: string) {
    if (!window.confirm('Mark this relationship as past? The other controller will be notified.')) return;
    setRemoving(true); setError('');
    try { await request(actor, `/relationships/${id}/end`, 'POST', { endDate: null }); changed('Spouse relationship marked as past.'); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not end relationship.'); }
    finally { setRemoving(false); }
  }
  return <><button className="back-button" onClick={props.back}>← {props.backLabel || 'Back to people'}</button><State loading={personState.loading} error={personState.error}>{person && <>
    <section className="profile-hero"><Avatar name={person.displayName} private={person.identityHidden} /><div><div className="profile-badges"><Badge tone="green">{person.accountId ? 'Member account' : 'Person-only record'}</Badge>{person.canEdit && <Badge tone="gold">You can edit this record</Badge>}</div><h1>{person.displayName}</h1><p>{person.identityHidden ? 'This identity is restricted.' : person.residence || 'Residence not recorded'} <span className="dot-separator">·</span> <span className="record-number">{person.id}</span></p></div><div className="profile-actions">{person.canEdit && <button data-edit-person={person.id} className="button primary" disabled={props.inlineEdit?.personId === person.id} onClick={() => edit({ kind: 'person', person })}>Edit person</button>}{(!bootstrap.publicDemo || person.canEdit) && !person.accountId && !person.identityHidden && <button className="button secondary" onClick={() => edit({ kind: 'account', person })}>Create linked account</button>}</div></section>
    {bootstrap.publicDemo && <HenryConnection actor={actor} personId={personId} revision={revision} fromHenry={bootstrap.actor.personId === bootstrap.henryPersonId} openRoute={props.openRoute} />}
    {props.inlineEdit?.personId === person.id && <InlinePersonEditor actor={actor} bootstrap={bootstrap} person={person} editing={props.inlineEdit} />}
    <div className="two-columns profile-details"><section className="panel"><div className="panel-heading"><h2>About this person</h2><span aria-hidden="true" className="chart-symbol">◉</span></div>{person.identityHidden ? <div className="private-message"><span aria-hidden="true">◇</span><h3>Identity protected</h3><p>Minor identities are shared only with approved accounts. Contact information has its own separate permissions.</p><button className="button secondary" onClick={() => edit({ kind: 'request', person, field: 'identity' })}>Request identity access</button></div> : <dl className="details-list"><div><dt>Birth year</dt><dd>{person.birthYear ?? 'Not recorded'}</dd></div><div><dt>Current residence</dt><dd>{person.residence || 'Not recorded'}</dd></div><div><dt>Ancestral / home area</dt><dd>{person.homeArea || 'Not recorded'}</dd></div><div><dt>Birthplace</dt><dd>{person.birthplace || 'Not recorded'}</dd></div>{person.isChild && person.birthYear == null && <div><dt>Age status</dt><dd>Child with uncertain age</dd></div>}</dl>}{person.canEdit && !person.accountId && <div className="steward-line"><small>{person.stewardId === actor ? 'You steward this person' : `Steward: ${bootstrap.accounts.find(account => account.id === person.stewardId)?.label || person.stewardId || 'Not assigned'}`}</small>{bootstrap.actor.admin && <button className="text-button" onClick={() => edit({ kind: 'steward', person })}>Reassign steward</button>}</div>}</section>
    <section className="panel"><div className="panel-heading"><h2>Contact & professional details</h2><Badge tone="muted">Shared by choice</Badge></div>{person.canEdit && <button className="button secondary" onClick={() => edit({ kind: 'share', person })}>Share information</button>}<dl className="details-list contact-list">{(['email', 'phone'] as const).map(field => <div key={field}><dt>{field === 'email' ? 'Email' : 'Phone'}</dt><dd>{person.restricted.includes(field) ? <><span className="muted-text">Restricted</span><button className="text-button" onClick={() => edit({ kind: 'request', person, field })}>Request access</button></> : person[field] || 'Not recorded'}</dd></div>)}</dl>{!person.identityHidden && <><div className="skills-list">{person.skills?.length ? person.skills.map(skill => <Badge key={skill}>{skill}</Badge>) : <span className="muted-text">No skills recorded</span>}</div>{person.skills?.length ? <p className="availability"><span className={person.available ? 'available-dot' : 'unavailable-dot'} />{person.available ? 'Available now' : 'Not currently available'}</p> : null}{person.canEdit && <><button className="button secondary" disabled={!bootstrap.actor.subscriber} onClick={() => edit({ kind: 'professional', person })}>Edit professional profile</button>{!bootstrap.actor.subscriber && <p className="help-text">Turn on the demo subscription to edit skills. Your saved profile remains visible.</p>}</>}</>}</section></div>
    <section className="panel family-panel"><div className="panel-heading"><div><span className="eyebrow">SHARED CONNECTIONS</span><h2>Family explorer</h2><p>Centred on {person.displayName}. Select a person to explore from their perspective.</p></div>{person.canEdit && <button className="button secondary" onClick={() => edit({ kind: 'relationship', person })}>＋ Add relationship</button>}</div><State loading={familyState.loading} error={familyState.error}>{familyState.data && <FamilyExplorer family={familyState.data} person={person} onSelect={openPerson} />}</State>
    {familyState.data && familyState.data.relationships.some(link => link.fromId === personId || link.toId === personId) && <details className="relationship-details">
      <summary>Manage direct relationships</summary>
      <p className="help-text">Corrections need agreement from the other controller. Ending a spouse relationship takes effect immediately.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <ul>{familyState.data.relationships.filter(link => link.fromId === personId || link.toId === personId).map(link => {
        const records = familyState.data!.people;
        const from = records.find(item => item.id === link.fromId);
        const to = records.find(item => item.id === link.toId);
        const canAct = Boolean(from?.canEdit || to?.canEdit);
        return <li key={link.id}><span><b>{from?.displayName || 'Unknown person'}</b> {link.type === 'parent' ? 'is parent of' : `is ${link.status === 'past' ? 'a past' : 'a current'} spouse of`} <b>{to?.displayName || 'Unknown person'}</b><small>{link.startDate || ''}{link.endDate ? ` – ${link.endDate}` : ''}</small></span>
          <div className="button-row">{link.type === 'spouse' && link.status === 'current' && <button className="text-button" disabled={!canAct || removing} onClick={() => endRelationship(link.id)}>Mark as past spouse</button>}
            <button className="text-button danger-text" disabled={!canAct || removing} onClick={() => edit({ kind: 'correction', person, relationshipId: link.id })}>Correct connection</button>
          </div></li>;
      })}</ul>
    </details>}</section>
    <Associations {...props} personId={personId} />
  </>}</State></>;
}

function FamilyExplorer({ family, person, onSelect }: { family: Family; person: Person; onSelect: (id: string) => void }) {
  const links = family.relationships;
  const parents = links.filter(link => link.type === 'parent' && link.toId === person.id).map(link => link.fromId);
  const grandparents = links.filter(link => link.type === 'parent' && parents.includes(link.toId)).map(link => link.fromId);
  const spouses = links.filter(link => link.type === 'spouse' && (link.fromId === person.id || link.toId === person.id));
  const siblings = links.filter(link => link.type === 'parent' && parents.includes(link.fromId) && link.toId !== person.id).map(link => link.toId);
  const children = links.filter(link => link.type === 'parent' && link.fromId === person.id).map(link => link.toId);
  const group = (title: string, ids: string[]) => <div className="family-generation"><h3>{title}</h3><div className="family-nodes">{[...new Set(ids)].map(id => node(id))}{ids.length === 0 && <span className="unknown-relative">Not recorded</span>}</div></div>;
  const node = (id: string, relation?: string) => { const record = family.people.find(item => item.id === id); return record ? <button key={id} className={`family-node ${record.id === person.id ? 'selected' : ''} ${record.identityHidden ? 'hidden-node' : ''}`} onClick={() => onSelect(id)}><Avatar name={record.displayName} private={record.identityHidden} small /><span><strong>{record.displayName}</strong><small>{relation || (record.identityHidden ? 'Protected identity' : record.birthYear ? `Born ${record.birthYear}` : 'Incomplete record')}</small><small className="record-number">{record.id}</small></span></button> : null; };
  const known = new Set([person.id, ...parents, ...grandparents, ...children, ...siblings, ...spouses.flatMap(link => [link.fromId, link.toId])]);
  const other = family.people.filter(item => !known.has(item.id)).map(item => item.id);
  return <div className="family-explorer" aria-label={`Family around ${person.displayName}`}>
    {group('Grandparents', grandparents)}{group('Parents', parents)}
    <div className="family-generation center-generation"><h3>Selected person & spouses</h3><div className="family-nodes">{node(person.id, 'Selected person')}{spouses.map(link => node(link.fromId === person.id ? link.toId : link.fromId, `${link.status === 'past' ? 'Past' : 'Current'} spouse`))}</div></div>
    {group('Siblings', siblings)}{group('Children', children)}{other.length > 0 && group('Other nearby connections', other)}
    <p className="help-text">Siblings share at least one recorded parent. Full or half sibling status is not inferred. Shows connections within two relationship steps. Missing links mean information is not recorded; they do not imply that no relative exists.</p>
  </div>;
}
