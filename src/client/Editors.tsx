import { useRef, useState } from 'react';
import type { Account, BusinessInput, Person, RelationshipInput } from '../shared/contracts';
import { request, useResource } from './api';
import { Badge, Modal, MutationForm, PersonFields, formText, personFromForm } from './ui';
import type { Editor, PageProps } from './types';

interface Props extends PageProps {
  editor: Editor;
  dirty: boolean;
  busy: boolean;
  onDirty: () => void;
  onBusy: (busy: boolean) => void;
  close: () => void;
  saved: () => void;
  switchActor: (actor: string) => void;
}

export function Editors(props: Props) {
  const { editor, actor, bootstrap, dirty, busy, onDirty, onBusy, close, saved } = props;
  const common = { onDirty, onBusy, onSaved: saved };
  if (editor.kind === 'person') return <Modal title={editor.person ? 'Edit person' : 'Add a person'} onClose={close} dirty={dirty} busy={busy}><MutationForm {...common} submitLabel={editor.person ? 'Save person' : 'Add person'} onSave={async form => { const payload = personFromForm(form); await request(actor, editor.person ? `/people/${editor.person.id}` : '/people', editor.person ? 'PATCH' : 'POST', payload); }}><p className="form-intro">{editor.person ? 'Update this shared record. Searches and views will use the saved information.' : 'Add an invented person. You will steward the record until an account is linked.'}</p><PersonFields person={editor.person} places={bootstrap.places} /></MutationForm></Modal>;
  if (editor.kind === 'account') return <AccountEditor {...props} />;
  if (editor.kind === 'relationship') return <RelationshipEditor {...props} person={editor.person} />;
  if (editor.kind === 'request') return <Modal title={`Request ${editor.field} access`} onClose={close} dirty={dirty} busy={busy}><MutationForm {...common} submitLabel="Send request" onSave={async form => { await request(actor, '/requests', 'POST', { personId: editor.person.id, field: editor.field, reason: formText(form, 'reason') }); }}><p className="form-intro">Ask the account holder or record steward of <b>{editor.person.displayName}</b> to share this specific information with <b>{bootstrap.actor.label}</b>.</p><div className="request-summary"><Badge>{editor.field}</Badge><span>Approval applies only to your acting account and can be revoked.</span></div><label>Reason for this request<textarea name="reason" required maxLength={500} rows={4} placeholder="Explain why you need this information…" /></label></MutationForm></Modal>;
  if (editor.kind === 'professional') return <Modal title="Edit professional profile" onClose={close} dirty={dirty} busy={busy}><MutationForm {...common} onSave={async form => { await request(actor, `/people/${editor.person.id}/professional`, 'PUT', { skills: formText(form, 'skills').split(',').map(skill => skill.trim()).filter(Boolean), available: new FormData(form).has('available') }); }}><p className="form-intro">Skills and availability for <b>{editor.person.displayName}</b>.</p><label>Skills & professions<textarea name="skills" rows={3} maxLength={1200} defaultValue={editor.person.skills?.join(', ') || ''} placeholder="Teaching, Tailoring, Bookkeeping" /><small>Separate each skill with a comma. Leave blank to clear the profile.</small></label><label className="checkbox"><input name="available" type="checkbox" defaultChecked={editor.person.available} /> Available now</label></MutationForm></Modal>;
  if (editor.kind === 'business') return <BusinessEditor {...props} />;
  if (editor.kind === 'steward') return <Modal title="Reassign record steward" onClose={close} dirty={dirty} busy={busy}><MutationForm {...common} submitLabel="Assign steward" onSave={async form => { await request(actor, `/people/${editor.person.id}/steward`, 'PATCH', { stewardId: formText(form, 'stewardId') }); }}><p className="form-intro">Choose the member account that maintains <b>{editor.person.displayName}</b>'s accountless record and decides its information requests.</p><label>New record steward<select name="stewardId" required defaultValue={editor.person.stewardId || ''}><option value="" disabled>Choose an account</option>{bootstrap.accounts.map(account => <option key={account.id} value={account.id}>{account.label}</option>)}</select></label></MutationForm></Modal>;
  return <Modal title="Reset the complete demo" onClose={close} dirty={dirty} busy={busy}><MutationForm {...common} submitLabel="Restore original baseline" onSave={async form => { await request(actor, '/reset', 'POST', { confirmation: formText(form, 'confirmation') }); }}><p className="form-intro"><b>This removes all experimental changes.</b> People, relationships, accounts, stewardship, professional and business records, requests, grants and subscriptions return to the original 500-person baseline.</p><p>Normal restarts preserve your edits. Use reset only when you want a fresh demonstration.</p><label>Type RESET to confirm<input name="confirmation" required pattern="RESET" autoComplete="off" placeholder="RESET" /></label><p className="help-text">Seed baseline {bootstrap.baselineVersion}. There is no undo.</p></MutationForm></Modal>;
}

function AccountEditor(props: Props) {
  const { actor, bootstrap, editor, dirty, busy, close, onDirty, onBusy, switchActor } = props;
  const existing = editor.kind === 'account' ? editor.person : undefined;
  const [mode, setMode] = useState<'new' | 'existing'>(existing ? 'existing' : 'new');
  const [search, setSearch] = useState('');
  const created = useRef<string | undefined>(undefined);
  const people = useResource<Person[]>(actor, `/people?q=${encodeURIComponent(search)}`);
  const options = people.data?.filter(person => !person.accountId && !person.identityHidden) || [];
  if (existing && !options.some(person => person.id === existing.id)) options.unshift(existing);
  return <Modal title="Create a demo account" onClose={close} dirty={dirty} busy={busy}><MutationForm onDirty={onDirty} onBusy={onBusy} onSaved={() => { if (created.current) switchActor(created.current); }} submitLabel="Create account & switch" onSave={async form => { const account = await request<Account>(actor, '/accounts', 'POST', mode === 'existing' ? { personId: formText(form, 'personId') } : { person: personFromForm(form) }); created.current = account.id; }}>
    <p className="form-intro">Link an accountless person, or create a new person and account together. The new account controls that person's record.</p><div className="segmented"><label><input type="radio" name="accountMode" checked={mode === 'new'} onChange={() => setMode('new')} /> New person</label><label><input type="radio" name="accountMode" checked={mode === 'existing'} onChange={() => setMode('existing')} /> Existing person</label></div>
    {mode === 'new' ? <PersonFields places={bootstrap.places} /> : <><label>Find an accountless person<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name or place…" /></label><label>Person to link<select name="personId" required defaultValue={existing?.id || ''}><option value="" disabled>Choose an existing person</option>{options.map(person => <option key={person.id} value={person.id}>{person.displayName} · {person.id}</option>)}</select></label>{people.error && <p className="error" role="alert">{people.error}</p>}<p className="help-text">Protected identities are omitted. Use a permitted identity to manage those records.</p></>}
    <p className="help-text">This is a password-free review tool, without identity verification. Only use invented details.</p>
  </MutationForm></Modal>;
}

function RelationshipEditor(props: Props & { person: Person }) {
  const { actor, bootstrap, dirty, busy, close, onDirty, onBusy, saved, person } = props;
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState('parent');
  const people = useResource<Person[]>(actor, `/people?q=${encodeURIComponent(search)}`);
  return <Modal title="Add a family relationship" onClose={close} dirty={dirty} busy={busy}><MutationForm onDirty={onDirty} onBusy={onBusy} onSaved={saved} submitLabel="Add relationship" onSave={async form => {
    const relativeId = formText(form, 'relativeId');
    const payload: RelationshipInput = { type: kind === 'spouse' ? 'spouse' : 'parent', fromId: kind === 'parent' ? relativeId : person.id, toId: kind === 'parent' ? person.id : relativeId, status: formText(form, 'status') as 'current' | 'past', startDate: formText(form, 'startDate') || null, endDate: formText(form, 'endDate') || null };
    await request(actor, '/relationships', 'POST', payload);
  }}><p className="form-intro">Connect an existing shared person to <b>{person.displayName}</b>. Create an incomplete person record first if a relative is not yet listed.</p><label>Relationship to {person.displayName}<select value={kind} onChange={event => setKind(event.target.value)}><option value="parent">Parent of this person</option><option value="child">Child of this person</option><option value="spouse">Spouse of this person</option></select></label><label>Find a relative<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search name, place or skill…" /></label><label>Relative<select name="relativeId" required defaultValue=""><option value="" disabled>Choose a person</option>{people.data?.filter(item => item.id !== person.id).map(item => <option key={item.id} value={item.id}>{item.displayName} · {item.id}{!item.canEdit && !bootstrap.actor.admin ? ' · administrator required' : ''}</option>)}</select></label>{people.error && <p className="error" role="alert">{people.error}</p>}<label>Relationship status<select name="status" defaultValue="current"><option value="current">Current</option>{kind === 'spouse' && <option value="past">Past</option>}</select></label><div className="form-grid"><label>Start date <span className="optional">optional</span><input type="date" name="startDate" /></label><label>End date <span className="optional">optional</span><input type="date" name="endDate" /></label></div><p className="help-text">Parents and children do not need a recorded marriage. Changes outside your editing authority require the demo administrator.</p></MutationForm></Modal>;
}

function BusinessEditor(props: Props) {
  const { actor, editor, dirty, busy, close, onDirty, onBusy, saved } = props;
  const business = editor.kind === 'business' ? editor.business : undefined;
  const [description, setDescription] = useState(business?.description || '');
  return <Modal title={business ? 'Edit business' : 'Add a business'} onClose={close} dirty={dirty} busy={busy}><MutationForm onDirty={onDirty} onBusy={onBusy} onSaved={saved} submitLabel={business ? 'Save business' : 'Add business'} onSave={async form => { const payload: BusinessInput = { name: formText(form, 'name'), category: formText(form, 'category'), description, location: formText(form, 'location'), available: new FormData(form).has('available') }; await request(actor, business ? `/businesses/${business.id}` : '/businesses', business ? 'PATCH' : 'POST', payload); }}><p className="form-intro">Create an invented business. Your account is its manager; you can manage several businesses.</p><label>Business name<input name="name" required maxLength={160} defaultValue={business?.name} /></label><div className="form-grid"><label>Category<input name="category" required maxLength={80} defaultValue={business?.category} list="business-categories" placeholder="e.g. Construction" /><datalist id="business-categories">{['Agriculture', 'Trade', 'Manufacturing', 'Accommodation & food', 'Mechanical repairs', 'Business support', 'Construction', 'Finance', 'Health', 'Education', 'Information & communication', 'Logistics'].map(category => <option key={category} value={category} />)}</datalist></label><label>Location<input name="location" maxLength={120} defaultValue={business?.location} /></label></div><label>Business description <span className="optional">optional</span><textarea name="description" rows={5} maxLength={10000} value={description} onChange={event => setDescription(event.target.value)} placeholder="Describe services, activities and specialities…" /><small className="character-count">{description.length.toLocaleString()} / 10,000 characters</small></label><label className="checkbox"><input type="checkbox" name="available" defaultChecked={business?.available ?? true} /> Available now</label></MutationForm></Modal>;
}
