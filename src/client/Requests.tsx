import { useState } from 'react';
import type { AccessRequest, RestrictedField } from '../shared/contracts';
import type { Grant, Inbox, Proposal } from '../shared/consent-contracts';
import { request, useResource } from './api';
import { Badge, Empty, Modal, State } from './ui';
import { fieldLabel } from './ConsentEditors';
import type { PageProps } from './types';
import './consent.css';

type View = 'decisions' | 'outgoing' | 'history' | 'grants' | 'updates';
type RequestType = 'all' | 'access' | 'family' | 'business';
function groups<T>(rows: T[], key: (row: T) => string) {
  const result = new Map<string, T[]>();
  for (const row of rows) result.set(key(row), [...(result.get(key(row)) || []), row]);
  return [...result.entries()];
}

export function Requests({ actor, revision, bootstrap, changed, openPerson }: PageProps) {
  const inbox = useResource<Inbox>(actor, '/inbox', revision);
  const [view, setView] = useState<View>('decisions');
  const [type, setType] = useState<RequestType>('all');
  const [status, setStatus] = useState('all');
  const [field, setField] = useState<RestrictedField | 'all'>('all');
  const [grouping, setGrouping] = useState<'person' | 'field'>('person');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const [revoke, setRevoke] = useState<{ title: string; grants: Grant[] }>();
  const data = inbox.data;
  const access = (data?.access || []).filter(item => (view === 'decisions' ? item.canDecide : view === 'outgoing' ? item.requesterId === actor : true) && (status === 'all' || item.status === status) && (field === 'all' || item.field === field));
  const proposals = (data?.proposals || []).filter(item => (type === 'all' || type === item.type) && (view === 'decisions' ? item.canDecide || item.canResolve : view === 'outgoing' ? item.proposerId === actor : true) && (status === 'all' || item.status === status));
  const grants = (data?.grants || []).filter(item => field === 'all' || item.field === field);
  const ownGrants = (data?.grants || []).filter(item => item.canRevoke && item.personId === bootstrap.actor.personId);
  const showAccess = type === 'all' || type === 'access';

  async function mutate(path: string, method: string, payload: unknown, message: string) {
    setBusy(true); setError('');
    try { await request(actor, path, method, payload); changed(message); return true; }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to update request.'); return false; }
    finally { setBusy(false); }
  }
  const decideAccess = (item: AccessRequest, status: 'approved' | 'denied') => mutate(`/requests/${item.id}`, 'PATCH', { status }, `Access ${status}.`);
  const decideProposal = (item: Proposal, action: string, resolution?: string) => mutate(`/proposals/${item.id}`, 'PATCH', { action, explanation: explanations[item.id] || '', ...(resolution ? { resolution } : {}) }, 'Proposal updated.');
  const preview = (title: string, selected: Grant[]) => { setError(''); setRevoke({ title, grants: selected.filter(item => item.canRevoke) }); };

  function accessCards() {
    return groups(access, item => grouping === 'person' ? item.personId : item.field).map(([key, outer]) => <section className="consent-group" key={key}>
      <h2>{grouping === 'person' ? <><span className="consent-role-label">Information about:</span><button className="inline-link" onClick={() => openPerson(outer[0].personId)}>{outer[0].personLabel}</button></> : `${fieldLabel(outer[0].field)} access`}</h2>
      {groups(outer, item => `${item.personId}:${item.requesterId}`).map(([recipientKey, recipientRows]) => <div className="consent-recipient" key={recipientKey}>
        {grouping === 'field' && <h3><span className="consent-role-label">Information about:</span><button className="inline-link" onClick={() => openPerson(recipientRows[0].personId)}>{recipientRows[0].personLabel}</button></h3>}
        <h3><span className="consent-role-label">Requested by:</span>{recipientRows[0].requesterLabel}</h3>
        {groups(recipientRows, item => item.bundleId || item.id).map(([bundleId, bundle]) => <article className="panel request-card" key={bundleId}>
          <span className="consent-role-label">Reason given</span>
          <blockquote>{bundle[0].reason}</blockquote>
          <ul className="request-fields">{bundle.map(item => <li key={item.id}>
            <div><strong>{fieldLabel(item.field)}</strong><Badge tone={item.status === 'approved' ? 'green' : item.status === 'pending' ? 'gold' : 'muted'}>{item.status}</Badge></div>
            {item.canDecide && <div className="button-row">
              {item.status === 'pending' && <><button className="button secondary" disabled={busy} onClick={() => void decideAccess(item, 'denied')}>Deny</button><button className="button primary" disabled={busy} onClick={() => void decideAccess(item, 'approved')}>Approve</button></>}
              {item.status === 'approved' && <button className="button secondary danger-text" disabled={busy} onClick={() => preview('Revoke this field', (data?.grants || []).filter(grant => grant.personId === item.personId && grant.recipientId === item.requesterId && grant.field === item.field))}>Revoke access</button>}
            </div>}
          </li>)}</ul>
        </article>)}
      </div>)}
    </section>);
  }

  function proposalCards() {
    return proposals.map(item => <article className="panel request-card proposal-card" key={item.id}>
      <div className="request-top"><Badge>{item.type === 'family' ? 'Family' : 'Business'}</Badge><Badge tone={item.status === 'pending' || item.status === 'escalated' ? 'gold' : item.status === 'approved' ? 'green' : 'muted'}>{item.status}</Badge></div>
      <h2>{item.title}</h2>
      {item.details && <p className="proposal-details">{item.details}</p>}
      {item.reason && <blockquote>{item.reason}</blockquote>}
      {item.role && <p>Proposed role: <b>{item.role}</b></p>}
      {item.explanation && <p className="proposal-explanation"><b>Response:</b> {item.explanation}</p>}
      {(item.canDecide || item.canEscalate || item.canResolve) && <label>Explanation <span className="optional">optional</span><textarea rows={2} maxLength={500} value={explanations[item.id] || ''} onChange={event => setExplanations(current => ({ ...current, [item.id]: event.target.value }))} /></label>}
      <div className="button-row">
        {item.canDecide && <><button className="button secondary" disabled={busy} onClick={() => void decideProposal(item, 'decline')}>Decline proposal</button><button className="button primary" disabled={busy || item.type === 'business' && !bootstrap.actor.subscriber} onClick={() => void decideProposal(item, 'approve')}>Approve proposal</button></>}
        {item.canCancel && <button className="text-button" disabled={busy} onClick={() => void decideProposal(item, 'cancel')}>Cancel proposal</button>}
        {item.canEscalate && <button className="button secondary" disabled={busy} onClick={() => void decideProposal(item, 'escalate')}>Ask administrator to review</button>}
        {item.canResolve && <><button className="button secondary" disabled={busy} onClick={() => void decideProposal(item, 'resolve', 'decline')}>Keep existing connection</button><button className="button primary" disabled={busy} onClick={() => void decideProposal(item, 'resolve', 'approve')}>Approve correction</button></>}
      </div>
      {item.canDecide && item.type === 'business' && !bootstrap.actor.subscriber && <p className="help-text">A subscription is required to confirm this business proposal. Declining is free.</p>}
    </article>);
  }

  function grantGroups() {
    return groups(grants, item => grouping === 'person' ? item.personId : item.field).map(([key, group]) => <section className="panel consent-grant-group" key={key}>
      <div className="panel-heading"><h2>{grouping === 'person' ? <><span className="consent-role-label">Information about:</span>{group[0].personLabel}</> : `${fieldLabel(group[0].field)} access`}</h2>{group.some(item => item.canRevoke) && <button className="text-button danger-text" disabled={busy} onClick={() => preview('Revoke this group’s access', group)}>Revoke group</button>}</div>
      {grouping === 'person' && group[0].personId !== bootstrap.actor.personId && group.some(item => item.canRevoke) && <button className="text-button danger-text person-revoke-all" disabled={busy} onClick={() => preview(`Revoke all access to ${group[0].personLabel}'s information`, (data?.grants || []).filter(item => item.personId === group[0].personId))}>Revoke all access to this person’s information</button>}
      {groups(group, item => `${item.personId}:${item.recipientId}`).map(([recipientKey, selected]) => <div className="consent-recipient" key={recipientKey}>
        {grouping === 'field' && <h3><span className="consent-role-label">Information about:</span>{selected[0].personLabel}</h3>}
        <div className="consent-recipient-heading"><h3><span className="consent-role-label">Access granted to:</span>{selected[0].recipientLabel}</h3>{selected.some(item => item.canRevoke) && <button className="text-button danger-text" disabled={busy} onClick={() => preview('Revoke access for this recipient', selected)}>Revoke recipient group</button>}</div>
        <ul className="request-fields">{selected.map(item => <li key={item.id}><div><strong>{fieldLabel(item.field)}</strong><small>{item.source === 'proactive' ? 'Shared proactively' : 'Approved request'}</small></div>{item.canRevoke && <button className="text-button danger-text" disabled={busy} onClick={() => preview('Revoke this field', [item])}>Revoke access</button>}</li>)}</ul>
      </div>)}
    </section>);
  }

  return <>
    <div className="page-heading"><div><span className="eyebrow">SHARED BY CHOICE</span><h1>Requests</h1><p>Review access and connection proposals, or manage information already shared.</p></div></div>
    <div className="tab-bar" aria-label="Request view">
      <button aria-pressed={view === 'decisions'} onClick={() => setView('decisions')}>For my decision {data?.pendingCount ? <Badge tone="gold">{data.pendingCount}</Badge> : null}</button>
      <button aria-pressed={view === 'outgoing'} onClick={() => setView('outgoing')}>My outgoing requests</button>
      <button aria-pressed={view === 'history'} onClick={() => setView('history')}>History</button>
      <button aria-pressed={view === 'grants'} onClick={() => setView('grants')}>Shared access</button>
      <button aria-pressed={view === 'updates'} onClick={() => setView('updates')}>Updates</button>
    </div>
    {view !== 'updates' && <div className="consent-toolbar">
      {view !== 'grants' && <label>Request type<select value={type} onChange={event => setType(event.target.value as RequestType)}><option value="all">All types</option><option value="access">Information access</option><option value="family">Family</option><option value="business">Business</option></select></label>}
      {view !== 'grants' && <label>Status<select value={status} onChange={event => setStatus(event.target.value)}>{['all', 'pending', 'approved', 'denied', 'declined', 'revoked', 'cancelled', 'escalated'].map(value => <option key={value} value={value}>{value === 'all' ? 'All statuses' : value}</option>)}</select></label>}
      {(showAccess || view === 'grants') && <><label>Information type<select value={field} onChange={event => setField(event.target.value as typeof field)}><option value="all">All information</option><option value="email">Email</option><option value="phone">Phone</option><option value="identity">Protected identity</option></select></label><label>Group access by<select value={grouping} onChange={event => setGrouping(event.target.value as typeof grouping)}><option value="person">Person</option><option value="field">Information type</option></select></label></>}
    </div>}
    {error && <p role="alert" className="error">{error}</p>}
    <State loading={inbox.loading} error={inbox.error}>
      {view === 'updates' ? data?.updates.length ? <ul className="request-updates">{data.updates.map(item => <li className="panel" key={item.id}>{item.message}</li>)}</ul> : <Empty>No updates yet.</Empty> : view === 'grants' ? <>
        <div className="consent-blanket"><p>This action affects only your own record. Stewarded people have separate controls below.</p><button className="button secondary danger-text" disabled={busy || ownGrants.length === 0} onClick={() => preview('Revoke all access to my information', ownGrants)}>Revoke all access to my information</button></div>
        {grants.length ? grantGroups() : <Empty>No active grants match this view.</Empty>}
      </> : <div className="request-list">{showAccess && accessCards()}{proposalCards()}{(!showAccess || access.length === 0) && proposals.length === 0 && <Empty>No requests match this view. Try another type or status.</Empty>}</div>}
    </State>
    {revoke && <Modal title={revoke.title} onClose={() => setRevoke(undefined)} dirty={false} busy={busy}>
      <div className="consent-revoke-preview"><p>Only these grants will be revoked. Pending requests and controller access are unchanged.</p><ul>{revoke.grants.map(item => <li key={item.id}><b>{item.personLabel}</b> · {item.recipientLabel} · {fieldLabel(item.field)}<small>{item.personId} / {item.recipientId}</small></li>)}</ul>
        {revoke.grants.length === 0 && <p>No active grants are available to revoke.</p>}{error && <p className="error" role="alert">{error}</p>}
        <div className="button-row"><button className="button secondary" disabled={busy} onClick={() => setRevoke(undefined)}>Cancel</button><button className="button primary" disabled={busy || revoke.grants.length === 0} onClick={async () => { if (await mutate('/grants/revoke', 'POST', { ids: revoke.grants.map(item => item.id) }, 'Access revoked.')) setRevoke(undefined); }}>{busy ? 'Revoking…' : 'Confirm revocation'}</button></div>
      </div>
    </Modal>}
  </>;
}
