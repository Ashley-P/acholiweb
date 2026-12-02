import type { RegistryId } from './registry-contracts';

export const APP_VERSION = '0.12.1';
export const BASELINE_VERSION = '1.0.0';
export const REGISTRY_BASELINE_VERSIONS: Record<RegistryId, string> = {
  scenario: BASELINE_VERSION, population: '1.1.0', 'extended-family': '1.0.0',
};
export type RestrictedField = 'email' | 'phone' | 'identity';
export interface Account { id: string; personId: string; label: string; admin: boolean; subscriber: boolean; scenario: string | null }
export interface PersonInput { displayName: string; birthYear: number | null; isChild: boolean; residence: string; homeArea: string; birthplace: string; email: string; phone: string }
export interface Person { id: string; displayName: string; identityHidden: boolean; birthYear?: number | null; isChild?: boolean; residence?: string; homeArea?: string; birthplace?: string; email?: string; phone?: string; accountId: string | null; stewardId?: string | null; skills?: string[]; available?: boolean; canEdit: boolean; restricted: RestrictedField[] }
export interface Relationship { id: string; type: 'parent' | 'spouse'; fromId: string; toId: string; status: 'current' | 'past'; startDate: string | null; endDate: string | null }
export type RelationshipInput = Omit<Relationship, 'id'>;
export type RelativeKind = 'parent' | 'child' | 'spouse';
export interface NewRelativeInput { kind: RelativeKind; person: PersonInput; status: 'current' | 'past'; startDate: string | null; endDate: string | null }
export interface CreatedRelative { person: Person; relationship: Relationship }
export interface AccessRequest { id: string; personId: string; personLabel: string; requesterId: string; requesterLabel: string; field: RestrictedField; reason: string; status: 'pending' | 'approved' | 'denied' | 'revoked'; canDecide: boolean; bundleId?: string }
export interface BusinessInput { name: string; category: string; description: string; location: string; available: boolean }
export interface Business extends BusinessInput { id: string; managerId: string; managerLabel: string; canEdit: boolean }
export interface Bootstrap { publicDemo?: boolean; demoAccounts?: Account[]; henryPersonId?: string; feedbackEnabled?: boolean; version: string; baselineVersion: string; actor: Account; accounts: Account[]; counts: { people: number; accounts: number; businesses: number }; places: string[]; registry?: { id: RegistryId; epoch: string; label: string } }
export interface Family { people: Person[]; relationships: Relationship[] }
export type FamilyStep = 'Parent' | 'Child' | 'Current spouse' | 'Past spouse';
export interface FamilyConnection {
  term: string | null;
  path: { id: string; displayName: string; identityHidden: boolean; via: FamilyStep | null }[];
}
export interface Insights { visiblePeople: number; hiddenPeople: number; residences: { label: string; count: number }[]; homeAreas: { label: string; count: number }[]; skills: { label: string; count: number }[]; businesses: { label: string; count: number }[] }
