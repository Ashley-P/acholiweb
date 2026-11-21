import type { Bootstrap, Business, Person, RestrictedField } from '../shared/contracts';
import type { Association } from '../shared/consent-contracts';

export type Section = 'overview' | 'profile' | 'people' | 'work' | 'visualisations' | 'requests' | 'admin' | 'credits';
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
  | { kind: 'share'; person: Person }
  | { kind: 'association'; business?: Business; person?: Person; association?: Association }
  | { kind: 'correction'; person: Person; relationshipId: string }
  | { kind: 'reset' };

export interface PageProps {
  actor: string;
  revision: number;
  bootstrap: Bootstrap;
  openPerson: (id: string) => void;
  edit: (editor: Editor) => void;
  changed: (message?: string) => void;
  inlineEdit?: {
    personId: string; dirty: boolean; busy: boolean;
    onDirty: () => void; onBusy: (busy: boolean) => void;
    onCancel: () => void; onSaved: () => void;
  };
}

export interface EditorProps extends PageProps {
  resetBaselineVersion?: string;
  editor: Editor;
  dirty: boolean;
  busy: boolean;
  onDirty: () => void;
  onBusy: (busy: boolean) => void;
  close: () => void;
  saved: () => void;
  switchActor: (actor: string) => void;
}
