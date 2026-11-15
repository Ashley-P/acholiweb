import { useState } from 'react';
import type { AccessRequest } from '../shared/contracts';
import { request, useResource } from './api';
import { Badge, Empty, State } from './ui';
import type { PageProps } from './types';

export function Requests({ actor, revision, changed, openPerson }: PageProps) {
  const requests = useResource<AccessRequest[]>(actor, '/requests', revision);
  const [filter, setFilter] = useState<'decisions' | 'outgoing'>('decisions');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const rows = requests.data?.filter(item => filter === 'decisions' ? item.canDecide : item.requesterId === actor) || [];
  async function decide(id: string, status: 'approved' | 'denied' | 'revoked') {
    setBusy(true); setError('');
    try { await request(actor, `/requests/${id}`, 'PATCH', { status }); changed(`Access ${status}.`); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to update request.'); }
    finally { setBusy(false); }
  }
  return <>
    <div className="page-heading"><div><span className="eyebrow">SHARED BY CHOICE</span><h1>Access requests</h1><p>Decide who can see a specific restricted field. Approvals apply only to the named account.</p></div></div>
    <div className="tab-bar" aria-label="Request view"><button aria-pressed={filter === 'decisions'} onClick={() => setFilter('decisions')}>For my decision {requests.data?.filter(item => item.canDecide && item.status === 'pending').length ? <Badge tone="gold">{requests.data.filter(item => item.canDecide && item.status === 'pending').length}</Badge> : null}</button><button aria-pressed={filter === 'outgoing'} onClick={() => setFilter('outgoing')}>My outgoing requests</button></div>
    {error && <p role="alert" className="error">{error}</p>}
    <State loading={requests.loading} error={requests.error}>{rows.length ? <div className="request-list">{rows.map(item => <article className="panel request-card" key={item.id}><div className="request-top"><Badge tone={item.status === 'approved' ? 'green' : item.status === 'pending' ? 'gold' : 'muted'}>{item.status}</Badge><span className="request-field">{item.field === 'identity' ? 'Identity access' : `${item.field === 'email' ? 'Email' : 'Phone'} access`}</span></div><h2><button className="inline-link" onClick={() => openPerson(item.personId)}>{item.personLabel}</button></h2><p><b>{item.requesterLabel}</b> requested {item.field === 'identity' ? 'identity information' : item.field}.</p><blockquote>{item.reason}</blockquote><div className="request-footer"><small>{item.status === 'approved' ? 'Access remains active until revoked.' : item.status === 'pending' ? 'Waiting for the account holder or record steward.' : item.status === 'revoked' ? 'The account no longer has this grant.' : 'Access was not granted.'}</small>{item.canDecide && <div className="button-row">{item.status === 'pending' && <><button className="button secondary" disabled={busy} onClick={() => decide(item.id, 'denied')}>Deny</button><button className="button primary" disabled={busy} onClick={() => decide(item.id, 'approved')}>Approve</button></>}{item.status === 'approved' && <button className="button secondary danger-text" disabled={busy} onClick={() => decide(item.id, 'revoked')}>Revoke access</button>}</div>}</div></article>)}</div> : <Empty>{filter === 'decisions' ? 'No access requests for you to decide. Requests for your own or stewarded records will appear here.' : 'You have not requested restricted information yet. Open a person and choose Request access.'}</Empty>}</State>
  </>;
}
