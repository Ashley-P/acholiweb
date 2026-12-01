import { useEffect, useState } from 'react';
import type { RegistryId, RegistrySelection } from '../shared/registry-contracts';
import type { Account } from '../shared/contracts';
import { SCENARIO_GUIDE } from '../shared/scenario-guide';
import { Modal } from './ui';
import './registry-controls.css';

export function RegistryControls({ selection, accounts, busy, switching, onSelect }: {
  selection?: RegistrySelection; accounts?: Account[]; busy: boolean; switching: boolean; onSelect: (id: RegistryId) => void;
}) {
  const [guide, setGuide] = useState(false);
  const active = selection?.registries.find(item => item.id === selection.activeId);
  useEffect(() => { setGuide(false); }, [selection?.epoch]);
  return <div className="registry-controls" aria-busy={switching}>
    <label>Registry<select aria-label="Registry" value={selection?.activeId || ''} disabled={!selection || busy || switching}
      onChange={event => onSelect(event.target.value as RegistryId)}>
      {!selection && <option value="">Loading registries…</option>}
      {selection?.registries.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
    </select></label>
    {selection && !selection.publicDemo && <button className="text-button" disabled={!selection || switching} onClick={() => setGuide(true)}>Scenario guide</button>}
    {switching && <span className="registry-switch-status" role="status">Switching registry…</span>}
    {guide && active && <Modal title={`Scenario guide — ${active.label}`} onClose={() => setGuide(false)} dirty={false}>
      <div className="scenario-guide">
        <p>{active.description} Baseline: {active.baselinePeople.toLocaleString()} people.</p>
        {active.id === 'extended-family' && <p>In Visualisations, find p021 to start from a founding ancestor. Expand branches in Family explorer or follow recorded links in Community network.</p>}
        <p className="guide-baseline-note">These examples describe the reset baseline. Your experiments may have changed the starting state. Opening this guide does not change any records.</p>
        {SCENARIO_GUIDE.map(item => <section key={item.id}>
          <h3>{item.title}</h3>
          <dl><dt>Demo identity</dt><dd>{accounts?.find(account => account.id === item.actorId)?.label || item.actorId}</dd><dt>Starting state</dt><dd>{item.startingState}</dd></dl>
          <ol>{item.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>
          <p><b>Expected result:</b> {item.expected}</p>
        </section>)}
      </div>
    </Modal>}
  </div>;
}
