import { useState } from 'react';
import type { Association, AssociationVisibility } from '../shared/consent-contracts';
import { request, useResource } from './api';
import { Badge, Empty, State } from './ui';
import type { PageProps } from './types';
import './consent.css';

export function Associations(props: PageProps & { personId?: string; businessId?: string; showEmpty?: boolean }) {
  const { actor, revision, personId, businessId, changed, edit } = props;
  const query = new URLSearchParams();
  if (personId) query.set('personId', personId);
  if (businessId) query.set('businessId', businessId);
  const associations = useResource<Association[]>(actor, `/associations?${query}`, revision);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function update(item: Association, action: 'visibility' | 'end', visibility?: AssociationVisibility) {
    if (action === 'end' && !window.confirm(`End the association between ${item.personLabel} and ${item.businessName}? It will disappear from ordinary listings.`)) return;
    setBusy(true); setError('');
    try { await request(actor, `/associations/${item.id}`, 'PATCH', { action, ...(visibility ? { visibility } : {}) }); changed(action === 'end' ? 'Business association ended.' : 'Association visibility updated.'); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to update association.'); }
    finally { setBusy(false); }
  }
  if (personId && !props.showEmpty && !associations.loading && !associations.error && !associations.data?.length) return null;
  return <div className="associations">
    {error && <p className="error" role="alert">{error}</p>}
    <State loading={associations.loading} error={associations.error}>
      {associations.data?.length ? <ul className="association-list">{associations.data.map(item => <li key={item.id}>
        <div><strong>{personId ? item.businessName : item.personLabel}</strong><p>{item.status === 'ended' ? 'Ended association' : item.visibility === 'hidden' ? 'Hidden association' : item.visibility === 'role' && item.role ? item.role : 'Associate'}</p>
          {item.canManage && item.role && item.visibility !== 'role' && <small>Agreed role: {item.role}</small>}
          {item.canManage && <Badge tone="muted">{item.visibility === 'hidden' ? 'Private to the involved accounts' : 'Visible in listings'}</Badge>}
        </div>
        {item.status === 'active' && <div className="association-actions">
          {item.canSetVisibility && <label>Association visibility<select aria-label={`Association visibility for ${item.businessName}`} value={item.visibility} disabled={busy} onChange={event => void update(item, 'visibility', event.target.value as AssociationVisibility)}>
            <option value="hidden">Hidden</option><option value="associate" disabled={!props.bootstrap.actor.subscriber && item.visibility === 'hidden'}>Named Associate</option><option value="role" disabled={!props.bootstrap.actor.subscriber && item.visibility !== 'role'}>Named role</option>
          </select></label>}
          {item.canProposeRole && <button className="text-button" disabled={busy || !props.bootstrap.actor.subscriber} onClick={() => edit({ kind: 'association', association: item })}>Propose role change</button>}
          {item.canEnd && <button className="text-button danger-text" disabled={busy} onClick={() => void update(item, 'end')}>End association</button>}
          {item.canSetVisibility && !props.bootstrap.actor.subscriber && <small>Hiding or reducing visibility is free. Revealing more requires a subscription.</small>}
        </div>}
      </li>)}</ul> : <Empty>No visible business associations.</Empty>}
    </State>
  </div>;
}
