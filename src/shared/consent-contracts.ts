import type { AccessRequest, RestrictedField } from './contracts';

export interface Grant {
  id: string; personId: string; personLabel: string; recipientId: string;
  recipientLabel: string; field: RestrictedField; source: 'request' | 'proactive'; canRevoke: boolean;
}
export interface Proposal {
  id: string; type: 'family' | 'business'; action: 'add' | 'remove' | 'associate' | 'role';
  status: 'pending' | 'approved' | 'declined' | 'cancelled' | 'escalated';
  title: string; reason: string; explanation: string; proposerId: string;
  personId: string; personLabel: string; otherPersonId?: string; businessId?: string;
  businessName?: string; role?: string; details?: string;
  canDecide: boolean; canCancel: boolean; canEscalate: boolean; canResolve: boolean;
}
export interface RequestUpdate { id: string; message: string }
export interface Inbox { access: AccessRequest[]; grants: Grant[]; proposals: Proposal[]; updates: RequestUpdate[]; pendingCount: number }
export type AssociationVisibility = 'hidden' | 'associate' | 'role';
export interface Association {
  id: string; personId: string; personLabel: string; businessId: string; businessName: string;
  role: string; visibility: AssociationVisibility; status: 'active' | 'ended';
  canManage: boolean; canSetVisibility: boolean; canProposeRole: boolean; canEnd: boolean;
}
