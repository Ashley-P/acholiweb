import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { PersonInput } from '../shared/contracts';

export function State({ loading, error, children }: { loading: boolean; error?: string; children: ReactNode }) {
  if (loading) return <div className="state" role="status"><span className="loading-dot" /> Loading records…</div>;
  if (error) return <div className="error" role="alert">{error} <span>Check that the local backend is running, then retry.</span><button onClick={() => location.reload()}>Retry</button></div>;
  return <>{children}</>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty"><span aria-hidden="true">◇</span><p>{children}</p></div>;
}

export function Badge({ children, tone = '' }: { children: ReactNode; tone?: string }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function Avatar({ private: hidden = false, small = false }: { name: string; private?: boolean; small?: boolean }) {
  return <span className={`avatar ${small ? 'small' : ''} ${hidden ? 'private' : ''}`} aria-hidden="true">
    {hidden ? <svg viewBox="0 0 40 40" fill="none"><rect x="10" y="18" width="20" height="16" rx="4" stroke="currentColor" strokeWidth="2.5" /><path d="M14 18v-5a6 6 0 0 1 12 0v5" stroke="currentColor" strokeWidth="2.5" /><circle cx="20" cy="25" r="2" fill="currentColor" /></svg>
      : <svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="23" fill="currentColor" opacity=".08"/><circle cx="24" cy="18" r="8" fill="currentColor" opacity=".78"/><path d="M6 43c1-10 8-16 18-16s17 6 18 16a30 30 0 0 1-36 0Z" fill="currentColor" opacity=".6"/></svg>}
  </span>;
}

export function Modal({ title, children, onClose, dirty, busy = false }: { title: string; children: ReactNode; onClose: () => void; dirty: boolean; busy?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const close = () => { if (!busy && (!dirty || window.confirm('Discard unsaved changes?'))) onClose(); };
  useEffect(() => {
    previousFocus.current = document.activeElement as HTMLElement;
    dialog.current?.showModal();
    return () => { dialog.current?.close(); previousFocus.current?.focus(); };
  }, []);
  return <dialog ref={dialog} className="dialog" onCancel={event => { event.preventDefault(); close(); }} aria-labelledby="dialog-title">
    <div className="dialog-heading"><div><span className="eyebrow">GOACHOLI256</span><h2 id="dialog-title">{title}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={close} disabled={busy}>×</button></div>
    {children}
  </dialog>;
}

export function MutationForm({ onSave, submitLabel = 'Save changes', children, onDirty, onBusy, onSaved }: { onSave: (form: HTMLFormElement) => Promise<void>; submitLabel?: string; children: ReactNode; onDirty: () => void; onBusy: (busy: boolean) => void; onSaved: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); onBusy(true); setError('');
    try { await onSave(form); onSaved(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to save. Please retry.'); }
    finally { setBusy(false); onBusy(false); }
  }
  return <form onSubmit={submit} onChange={onDirty}>
    <fieldset disabled={busy} className="form-fields">{children}</fieldset>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="form-footer"><span>Changes are saved to this local demo.</span><button className="button primary" type="submit" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button></div>
  </form>;
}

export const blankPerson: PersonInput = { displayName: '', birthYear: null, isChild: false, residence: '', homeArea: '', birthplace: '', email: '', phone: '' };

export function PersonFields({ person = blankPerson, places }: { person?: Partial<PersonInput>; places: string[] }) {
  return <>
    <label className="full">Display name<input name="displayName" required maxLength={160} defaultValue={person.displayName} autoComplete="off" placeholder="Use the person's preferred name" /><small>Name components and inherited surnames are not required.</small></label>
    <div className="form-grid"><label>Birth year <span className="optional">optional</span><input type="number" name="birthYear" min="1900" max={new Date().getFullYear()} defaultValue={person.birthYear ?? ''} placeholder="Unknown" /></label><label className="checkbox align-end"><input type="checkbox" name="isChild" defaultChecked={person.isChild} /> Child with uncertain age</label></div>
    <p className="help-text">Under-18 and uncertain-age child identities are restricted. A birth year is treated conservatively until adulthood is established.</p>
    <datalist id="place-options">{places.map(place => <option key={place} value={place} />)}</datalist>
    <div className="form-grid"><label>Current residence<input name="residence" list="place-options" defaultValue={person.residence} placeholder="Town, district or country" maxLength={120} /></label><label>Ancestral / home area<input name="homeArea" list="place-options" defaultValue={person.homeArea} placeholder="May differ from residence" maxLength={120} /></label></div>
    <label>Birthplace<input name="birthplace" list="place-options" defaultValue={person.birthplace} maxLength={120} /></label>
    <div className="form-grid"><label>Email <Badge tone="muted">Restricted</Badge><input name="email" type="email" defaultValue={person.email} maxLength={254} placeholder="name@example.test" /></label><label>Phone <Badge tone="muted">Restricted</Badge><input name="phone" defaultValue={person.phone} maxLength={80} placeholder="Fictional contact only" /></label></div>
  </>;
}

export function personFromForm(form: HTMLFormElement): PersonInput {
  const values = new FormData(form);
  const text = (key: string) => String(values.get(key) ?? '').trim();
  return { displayName: text('displayName'), birthYear: text('birthYear') ? Number(text('birthYear')) : null, isChild: values.has('isChild'), residence: text('residence'), homeArea: text('homeArea'), birthplace: text('birthplace'), email: text('email'), phone: text('phone') };
}

export const formText = (form: HTMLFormElement, key: string) => String(new FormData(form).get(key) ?? '').trim();
