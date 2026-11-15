import type { Bootstrap, Business, Person, RestrictedField } from '../shared/contracts';

export type Section = 'overview' | 'profile' | 'people' | 'work' | 'requests' | 'admin';
export interface PlaceFacet { field: 'residence' | 'homeArea'; value: string }
export interface WorkFacet { field: 'skill' | 'category'; value: string }
export type Editor =
  | { kind: 'person'; person?: Person }
  | { kind: 'account'; person?: Person }
  | { kind: 'request'; person: Person; field: RestrictedField }
  | { kind: 'professional'; person: Person }
  | { kind: 'business'; business?: Business }
  | { kind: 'relationship'; person: Person }
  | { kind: 'steward'; person: Person }
  | { kind: 'reset' };

export interface PageProps {
  actor: string;
  revision: number;
  bootstrap: Bootstrap;
  openPerson: (id: string) => void;
  edit: (editor: Editor) => void;
  changed: (message?: string) => void;
}

export interface EditorProps extends PageProps {
  editor: Editor;
  dirty: boolean;
  busy: boolean;
  onDirty: () => void;
  onBusy: (busy: boolean) => void;
  close: () => void;
  saved: () => void;
  switchActor: (actor: string) => void;
}
