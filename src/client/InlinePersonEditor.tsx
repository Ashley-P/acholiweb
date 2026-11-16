import { useEffect, useRef } from 'react';
import type { Person } from '../shared/contracts';
import { request } from './api';
import type { PageProps } from './types';
import { MutationForm, PersonFields, personFromForm } from './ui';

export function InlinePersonEditor({ actor, bootstrap, person, editing }: {
  actor: string; bootstrap: PageProps['bootstrap']; person: Person;
  editing: NonNullable<PageProps['inlineEdit']>;
}) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    section.current?.querySelector<HTMLInputElement>('input[name="displayName"]')?.focus();
    return () => {
      requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`[data-edit-person="${CSS.escape(person.id)}"]`)?.focus());
    };
  }, [person.id]);
  return <section ref={section} className="panel inline-person-editor" role="region" aria-labelledby="inline-person-heading">
    <div className="panel-heading"><h2 id="inline-person-heading">Edit person details</h2>
      <button className="button secondary" disabled={editing.busy} onClick={() => {
        if (!editing.dirty || window.confirm('Discard unsaved changes?')) editing.onCancel();
      }}>Cancel editing</button>
    </div>
    <MutationForm onDirty={editing.onDirty} onBusy={editing.onBusy} onSaved={editing.onSaved}
      onSave={async form => { await request(actor, `/people/${person.id}`, 'PATCH', personFromForm(form)); }}>
      <PersonFields person={person} places={bootstrap.places} />
    </MutationForm>
  </section>;
}
