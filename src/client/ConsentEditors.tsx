import { useState, type FormEvent } from 'react';
import type { Business, Person, RestrictedField } from '../shared/contracts';
import { request, useResource } from './api';
import { Badge, Modal, MutationForm, State, formText } from './ui';
import type { EditorProps } from './types';
import './consent.css';

export function ConsentEditors(props: EditorProps) {
  if (props.editor.kind === 'share') return <ShareEditor {...props} person={props.editor.person} />;
  if (props.editor.kind === 'correction') return <CorrectionEditor {...props} />;
  return <AssociationEditor {...props} />;
}

function ShareEditor(props: EditorProps & { person: Person }) {
  const { actor, bootstrap, person, dirty, close, saved, onDirty, onBusy } = props;
  const [recipientId, setRecipientId] = useState('');
  const [fields, setFields] = useState<RestrictedField[]>([]);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const minor = person.birthYear == null ? person.isChild : new Date().getUTCFullYear() - person.birthYear <= 18;
  const choices: RestrictedField[] = minor ? ['email', 'phone', 'identity'] : ['email', 'phone'];
  const recipients = bootstrap.accounts.filter(account => account.id !== actor);
  const recipient = recipients.find(account => account.id === recipientId);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    if (!recipient || fields.length === 0) { setError('Choose a recipient and at least one field.'); return; }
    if (!review) { setReview(true); return; }
    setBusy(true); onBusy(true);
    try { await request(actor, '/grants', 'POST', { personId: person.id, recipientId, fields }); saved(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to share information.'); }
    finally { setBusy(false); onBusy(false); }
  }
  return <Modal title="Share information" onClose={close} dirty={dirty} busy={busy}>
    <form onSubmit={submit} onChange={onDirty}>
      <fieldset className="form-fields" disabled={busy}>
        {!review ? <>
          <p>Give a named account access to selected information about <b>{person.displayName}</b>.</p>
          <label>Recipient account<select value={recipientId} onChange={event => setRecipientId(event.target.value)} required>
            <option value="" disabled>Choose a member account</option>
            {recipients.map(account => <option key={account.id} value={account.id}>{account.label} · {account.id}</option>)}
          </select></label>
          <fieldset className="consent-field-choices"><legend>Information to share</legend>
            {choices.map(field => <label className="checkbox" key={field}><input type="checkbox" checked={fields.includes(field)} onChange={event => setFields(current => event.target.checked ? [...current, field] : current.filter(value => value !== field))} />{fieldLabel(field)}</label>)}
          </fieldset>
        </> : <section className="consent-preview" aria-label="Access preview">
          <h3>Review this access</h3>
          <dl><dt>Person</dt><dd>{person.displayName} · {person.id}</dd><dt>Recipient</dt><dd>{recipient?.label} · {recipientId}</dd><dt>Information</dt><dd>{fields.map(fieldLabel).join(', ')}</dd></dl>
          <p>This account will be able to read these fields until access is revoked.</p>
          <button type="button" className="text-button" onClick={() => setReview(false)}>Change selection</button>
        </section>}
      </fieldset>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="form-footer"><span>Only this person and recipient are affected.</span><button className="button primary" disabled={busy} type="submit">{busy ? 'Sharing…' : review ? 'Grant access' : 'Review access'}</button></div>
    </form>
  </Modal>;
}

function CorrectionEditor(props: EditorProps) {
  const { editor, actor, dirty, busy, close, onDirty, onBusy, saved } = props;
  if (editor.kind !== 'correction') return null;
  return <Modal title="Correct a family connection" onClose={close} dirty={dirty} busy={busy}>
    <MutationForm onDirty={onDirty} onBusy={onBusy} onSaved={saved} submitLabel="Propose correction" onSave={async form => {
      await request(actor, '/relationship-proposals', 'POST', { action: 'remove', relationshipId: editor.relationshipId, reason: formText(form, 'reason') });
    }}>
      <p>Explain why this connection involving <b>{editor.person.displayName}</b> is incorrect. It stays in the family explorer until the other controller agrees or an administrator resolves an escalated correction.</p>
      <label>Reason for correction<textarea name="reason" required maxLength={500} rows={4} /></label>
      <p className="help-text">To record that a spouse relationship ended, use Mark as past instead.</p>
    </MutationForm>
  </Modal>;
}

function AssociationEditor(props: EditorProps) {
  const { editor, actor, bootstrap, revision, dirty, busy, close, onDirty, onBusy, saved } = props;
  const businesses = useResource<Business[]>(actor, '/businesses', revision);
  const people = useResource<Person[]>(actor, '/people', revision);
  const initial = editor.kind === 'association' ? editor : undefined;
  const association = initial?.association;
  const [businessId, setBusinessId] = useState(association?.businessId || initial?.business?.id || '');
  const [personId, setPersonId] = useState(association?.personId || initial?.person?.id || bootstrap.actor.personId);
  const selectedBusiness = businesses.data?.find(business => business.id === businessId);
  const managing = selectedBusiness?.managerId === actor;
  const eligible = (people.data || []).filter(person => person.accountId && !person.identityHidden && person.birthYear != null && new Date().getUTCFullYear() - person.birthYear > 18 && (managing || person.id === bootstrap.actor.personId));
  const title = association ? 'Propose job-role change' : 'Propose a business association';
  return <Modal title={title} onClose={close} dirty={dirty} busy={busy}>
    <MutationForm onDirty={onDirty} onBusy={onBusy} onSaved={saved} submitLabel={association ? 'Propose role change' : 'Send association proposal'} onSave={async form => {
      if (!bootstrap.actor.subscriber) throw new Error('A subscription is required to propose an association or job-role change.');
      if (association) await request(actor, `/associations/${association.id}/role`, 'POST', { role: formText(form, 'role'), reason: formText(form, 'reason') });
      else {
        if (!eligible.some(person => person.id === personId)) throw new Error('Choose an eligible adult member.');
        await request(actor, '/associations', 'POST', { businessId, personId, role: formText(form, 'role') });
      }
    }}>
      <p className="form-intro">Both the person and business manager agree before a connection or changed role is established. New associations start hidden.</p>
      {!bootstrap.actor.subscriber && <p className="entitlement-note">Turn on your demo subscription to propose or confirm business associations.</p>}
      {association ? <div className="request-summary"><Badge>{association.businessName}</Badge><span>{association.personLabel}</span></div> : <>
        <State loading={businesses.loading || people.loading} error={businesses.error || people.error}>
          <label>Business<select required value={businessId} onChange={event => { setBusinessId(event.target.value); setPersonId(bootstrap.actor.personId); }}>
            <option value="" disabled>Choose a business</option>
            {businesses.data?.map(business => <option key={business.id} value={business.id}>{business.name} · {business.id}</option>)}
          </select></label>
          <label>Person to associate<select required value={personId} onChange={event => setPersonId(event.target.value)}>
            {!eligible.some(person => person.id === personId) && <option value="" disabled>Choose an adult member</option>}
            {eligible.map(person => <option key={person.id} value={person.id}>{person.displayName} · {person.id}</option>)}
          </select></label>
        </State>
      </>}
      <label>Job role <span className="optional">optional</span><input name="role" maxLength={120} defaultValue={association?.role || ''} placeholder="e.g. Carpenter" /></label>
      {association && <label>Reason for role change <span className="optional">optional</span><textarea name="reason" maxLength={500} rows={3} /></label>}
    </MutationForm>
  </Modal>;
}

export const fieldLabel = (field: RestrictedField) => field === 'identity' ? 'Protected identity' : field === 'email' ? 'Email' : 'Phone';
