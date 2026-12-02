import type { Relationship } from './contracts';

/** Null means the value is unavailable to this viewer. IDs also identify anonymous family nodes. */
export interface VisualPerson {
  id: string;
  displayName: string;
  identityHidden: boolean;
  birthYear: number | null;
  residence: string | null;
  homeArea: string | null;
  birthplace: string | null;
  skills: string[] | null;
}

export interface VisualBusiness {
  id: string;
  name: string;
  category: string;
  managerPersonId: string;
}

/** Management is carried by VisualBusiness. This link represents visible, confirmed association. */
export interface VisualAssociation { personId: string; businessId: string }

export interface VisualisationSnapshot {
  /** Fingerprint of this actor-visible projection, used to restore compatible inspections. */
  projectionId: string;
  people: VisualPerson[];
  relationships: Relationship[];
  businesses: VisualBusiness[];
  associations: VisualAssociation[];
}
