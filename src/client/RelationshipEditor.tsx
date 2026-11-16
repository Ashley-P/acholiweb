import { useEffect, useRef, useState } from 'react';
import type { NewRelativeInput, Person, RelationshipInput, RelativeKind } from '../shared/contracts';
import { request } from './api';
import { Modal, MutationForm, PersonFields, blankPerson, personFromForm } from './ui';
import { RelativePicker } from './RelativePicker';
import type { EditorProps } from './types';

export function RelationshipEditor(props: EditorProps & { person: Person }) {
  const { actor, bootstrap, revision, dirty, busy, close, onDirty, onBusy, saved, person } = props;
  const [kind, setKind] = useState<RelativeKind>('parent');
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Person>();
  const [initialName, setInitialName] = useState('');
  const [hasNewForm, setHasNewForm] = useState(false);
  const [status, setStatus] = useState<'current' | 'past'>('current');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const newFields = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode === 'new') newFields.current?.querySelector<HTMLInputElement>('input[name="displayName"]')?.focus();
  }, [mode]);

  function createNew() {
    if (!hasNewForm) { setInitialName(search); setHasNewForm(true); }
    setMode('new'); onDirty();
  }

  return <Modal title="Add a family relationship" onClose={close} dirty={dirty} busy={busy}>
    <MutationForm onDirty={onDirty} onBusy={onBusy} onSaved={saved}
      submitLabel={mode === 'new' ? 'Create & link relative' : selected && !selected.canEdit && !bootstrap.actor.admin ? 'Send family proposal' : 'Add relationship'}
      onSave={async form => {
        const relationship = {
          status: kind === 'spouse' ? status : 'current' as const,
          startDate: kind === 'spouse' ? startDate || null : null,
          endDate: kind === 'spouse' && status === 'past' ? endDate || null : null,
        };
        if (mode === 'new') {
          const payload: NewRelativeInput = { kind, person: personFromForm(form), ...relationship };
          await request(actor, `/people/${person.id}/relatives`, 'POST', payload);
        } else {
          if (!selected) throw new Error('Choose a matching person or add a new relative.');
          const payload: RelationshipInput = {
            type: kind === 'spouse' ? 'spouse' : 'parent',
            fromId: kind === 'parent' ? selected.id : person.id,
            toId: kind === 'parent' ? person.id : selected.id,
            ...relationship,
          };
          await request(actor, '/relationship-proposals', 'POST', { action: 'add', relationship: payload, reason: String(new FormData(form).get('reason') || '').trim() });
        }
      }}>
      <p className="form-intro">Add a shared family connection for <b>{person.displayName}</b>. Choose an existing person or create a relative here.</p>
      <label>Relationship to {person.displayName}
        <select value={kind} onChange={event => setKind(event.target.value as RelativeKind)}>
          <option value="parent">Parent of this person</option>
          <option value="child">Child of this person</option>
          <option value="spouse">Spouse of this person</option>
        </select>
      </label>
      {mode === 'existing' && <RelativePicker actor={actor} revision={revision} excludeId={person.id}
        administrator={bootstrap.actor.admin} search={search} selected={selected}
        onSearch={value => { setSearch(value); setSelected(undefined); onDirty(); }}
        onSelect={relative => { setSelected(relative); setSearch(relative.displayName); onDirty(); }}
        onCreate={createNew} />}
      {mode === 'existing' && selected && !selected.canEdit && !bootstrap.actor.admin && <label>Note for the other controller <span className="optional">optional</span><textarea name="reason" rows={3} maxLength={500} /></label>}
      {hasNewForm && <div ref={newFields} hidden={mode !== 'new'}>
        <fieldset disabled={mode !== 'new'} className="form-fields new-relative-fields">
          <div className="new-relative-heading"><h3>New relative details</h3>
            <button type="button" className="text-button" onClick={() => { setMode('existing'); onDirty(); }}>Use an existing person</button>
          </div>
          <p className="help-text">This creates a person and family link together, without a member account. Nothing is saved until you submit successfully.</p>
          <PersonFields person={{ ...blankPerson, displayName: initialName }} places={bootstrap.places} />
        </fieldset>
      </div>}
      {kind === 'spouse' && <>
        <label>Relationship status<select value={status} onChange={event => setStatus(event.target.value as 'current' | 'past')}>
          <option value="current">Current</option><option value="past">Past</option>
        </select></label>
        <div className="form-grid"><label>Start date <span className="optional">optional</span>
          <input type="date" value={startDate} onChange={event => setStartDate(event.target.value)} />
        </label>{status === 'past' && <label>End date <span className="optional">optional</span>
          <input type="date" value={endDate} onChange={event => setEndDate(event.target.value)} />
        </label>}</div>
      </>}
      <p className="help-text">Parents and children do not need a recorded marriage. Connections involving another controller wait for their agreement.</p>
    </MutationForm>
  </Modal>;
}
