import { randomUUID } from 'node:crypto';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { AccountRow, PersonRow } from './registry';
import type { Person, Relationship } from '../shared/contracts';
import type { Association, AssociationVisibility, Proposal, RequestUpdate } from '../shared/consent-contracts';
import { transaction } from './database';
import { date, fail, keys, object, text } from './validation';

interface WorkflowContext {
  person: (id: string) => PersonRow;
  actor: (id: string) => AccountRow;
  controls: (actor: AccountRow, person: PersonRow) => boolean;
  project: (actor: AccountRow, person: PersonRow) => Person;
  accountLabel: (actor: AccountRow, account: AccountRow) => string;
  insertRelationship: (actor: AccountRow, value: unknown) => Relationship;
}
interface ProposalRow {
  id: string; type: Proposal['type']; action: Proposal['action']; status: Proposal['status'];
  proposer_id: string; proposer_person_id: string; person_id: string; other_person_id: string | null;
  business_id: string | null; relationship_id: string | null; association_id: string | null;
  payload: string; reason: string; explanation: string;
}
interface RelationshipRow { id: string; type: 'parent' | 'spouse'; from_id: string; to_id: string; status: 'current' | 'past'; start_date: string | null; end_date: string | null }
interface BusinessRow { id: string; name: string; manager_id: string }
interface AssociationRow { id: string; person_id: string; business_id: string; role: string; visibility: AssociationVisibility; status: 'active'|'ended' }
const id = (kind: string) => `${kind}-${randomUUID()}`;

/** Owns consent transitions and actor-specific proposal/association projections. */
export class ConsentWorkflow {
  constructor(private db: DatabaseSync, private context: WorkflowContext) {}
  private all<T>(sql: string, ...args: SQLInputValue[]) { return this.db.prepare(sql).all(...args) as unknown as T[]; }
  private one<T>(sql: string, ...args: SQLInputValue[]) { return this.db.prepare(sql).get(...args) as unknown as T | undefined; }
  private run(sql: string, ...args: SQLInputValue[]) { return this.db.prepare(sql).run(...args); }
  private controller(personId: string) { const person = this.context.person(personId); return person.account_id ?? person.steward_id; }
  private recipient(row: ProposalRow) {
    if (row.type === 'family') return this.controller(row.proposer_person_id === row.person_id ? row.other_person_id! : row.person_id);
    const business = this.one<{manager_id:string}>('SELECT manager_id FROM businesses WHERE id=?', row.business_id!);
    return row.proposer_person_id === row.person_id ? business?.manager_id : this.controller(row.person_id);
  }
  notify(recipientId: string, personId: string | null, otherPersonId: string | null, businessId: string | null, message: string) {
    this.run('INSERT INTO request_updates(id,recipient_id,person_id,other_person_id,business_id,message) VALUES(?,?,?,?,?,?)', id('update'), recipientId, personId, otherPersonId, businessId, message);
  }
  updates(actor: AccountRow): RequestUpdate[] {
    return this.all<{id:string;message:string;person_id:string|null;other_person_id:string|null}>('SELECT * FROM request_updates WHERE recipient_id=? ORDER BY rowid DESC', actor.id)
      .map(row => ({ id: row.id, message: `${row.message}${row.person_id ? ` — ${this.context.project(actor, this.context.person(row.person_id)).displayName}` : ''}${row.other_person_id ? ` / ${this.context.project(actor, this.context.person(row.other_person_id)).displayName}` : ''}.` }));
  }
  proposals(actor: AccountRow): Proposal[] {
    return this.all<ProposalRow>('SELECT * FROM proposals ORDER BY rowid DESC')
      .filter(row => row.proposer_id === actor.id || this.controller(row.proposer_person_id) === actor.id || this.recipient(row) === actor.id || row.status === 'escalated' && actor.admin)
      .map(row => this.projectProposal(actor, row));
  }
  private projectProposal(actor: AccountRow, row: ProposalRow): Proposal {
    const personLabel = this.context.project(actor, this.context.person(row.person_id)).displayName;
    const other = row.other_person_id ? this.context.project(actor, this.context.person(row.other_person_id)).displayName : '';
    const business = row.business_id ? this.one<{name:string}>('SELECT name FROM businesses WHERE id=?', row.business_id) : undefined;
    const payload = JSON.parse(row.payload) as { relationship?: Relationship; snapshot?: RelationshipRow; role?: string };
    const relationship = payload.relationship ?? (payload.snapshot && {
      type: payload.snapshot.type, fromId: payload.snapshot.from_id, toId: payload.snapshot.to_id,
      status: payload.snapshot.status, startDate: payload.snapshot.start_date, endDate: payload.snapshot.end_date,
    });
    const details = relationship
      ? `${relationship.type === 'parent' ? 'Parent' : 'Spouse'}: ${this.context.project(actor, this.context.person(relationship.fromId)).displayName} is ${relationship.type === 'parent' ? 'parent' : 'spouse'} of ${this.context.project(actor, this.context.person(relationship.toId)).displayName}. Status: ${relationship.status}. Start: ${relationship.startDate || 'not recorded'}. End: ${relationship.endDate || 'not recorded'}.`
      : `Requested job role: ${payload.role || 'Associate (no job role)'}.`;
    return { id: row.id, type: row.type, action: row.action, status: row.status,
      title: `${row.type === 'family' ? 'Family' : 'Business'} ${row.action}: ${personLabel}${other ? ` / ${other}` : ''}${business ? ` / ${business.name}` : ''}`,
      reason: row.reason, explanation: row.explanation, details, proposerId: row.proposer_id,
      personId: row.person_id, personLabel, otherPersonId: row.other_person_id ?? undefined,
      businessId: row.business_id ?? undefined, businessName: business?.name, role: payload.role,
      canDecide: row.status === 'pending' && this.recipient(row) === actor.id,
      canCancel: row.status === 'pending' && this.controller(row.proposer_person_id) === actor.id,
      canEscalate: row.action === 'remove' && row.status === 'declined' && this.controller(row.proposer_person_id) === actor.id,
      canResolve: row.status === 'escalated' && !!actor.admin };
  }
  private relationship(relationshipId: string) {
    const relationship = this.one<RelationshipRow>('SELECT * FROM relationships WHERE id=?', relationshipId);
    if (!relationship) fail(404, 'Relationship not found.');
    return relationship;
  }
  private validateRelationship(actor: AccountRow, value: unknown) {
    // Reuse the canonical integrity checks, including post-insert ancestry checks,
    // without publishing a relationship or uncertain-age flag before consent.
    this.db.exec('SAVEPOINT validate_relationship');
    try { this.context.insertRelationship(actor, value); }
    finally { this.db.exec('ROLLBACK TO validate_relationship; RELEASE validate_relationship;'); }
  }
  private insertProposal(actor: AccountRow, data: Pick<ProposalRow, 'type'|'action'|'proposer_person_id'|'person_id'> & Partial<ProposalRow>) {
    const proposalId = id('proposal');
    this.run("INSERT INTO proposals(id,type,action,status,proposer_id,proposer_person_id,person_id,other_person_id,business_id,relationship_id,association_id,payload,reason) VALUES(?,?,?,'pending',?,?,?,?,?,?,?,?,?)", proposalId, data.type, data.action, actor.id, data.proposer_person_id, data.person_id, data.other_person_id ?? null, data.business_id ?? null, data.relationship_id ?? null, data.association_id ?? null, data.payload ?? '{}', data.reason ?? '');
    return this.projectProposal(actor, this.one<ProposalRow>('SELECT * FROM proposals WHERE id=?', proposalId)!);
  }
  familyProposal(actor: AccountRow, value: unknown) {
    const body = object(value); keys(body, ['action', 'relationship', 'relationshipId', 'reason']);
    if (body.action !== 'add' && body.action !== 'remove') fail(400, 'Choose add or remove.');
    const reason = text(body.reason ?? '', 'Reason', 500, body.action === 'remove');
    const relationship = body.action === 'add' ? object(body.relationship) : undefined;
    const existing = body.action === 'remove' ? this.relationship(text(body.relationshipId, 'Relationship', 100, true)) : undefined;
    const first = this.context.person(existing?.from_id ?? text(relationship!.fromId, 'First person', 100, true));
    const second = this.context.person(existing?.to_id ?? text(relationship!.toId, 'Second person', 100, true));
    const controlsFirst = this.context.controls(actor, first); const controlsSecond = this.context.controls(actor, second);
    if (!controlsFirst && !controlsSecond) fail(403, 'Control of one linked person is required.');
    return transaction(this.db, () => {
      if (relationship) this.validateRelationship(actor, relationship);
      if (controlsFirst && controlsSecond) {
        if (relationship) return this.context.insertRelationship(actor, relationship);
        this.run('DELETE FROM relationships WHERE id=?', existing!.id); return { ok: true };
      }
      const duplicate = this.one("SELECT id FROM proposals WHERE type='family' AND action=? AND status IN ('pending','escalated') AND ((person_id=? AND other_person_id=?) OR (person_id=? AND other_person_id=?))", body.action as string, first.id, second.id, second.id, first.id);
      if (duplicate) fail(409, 'A proposal for this connection is already pending.');
      return this.insertProposal(actor, { type: 'family', action: body.action as 'add'|'remove', proposer_person_id: controlsFirst ? first.id : second.id, person_id: first.id, other_person_id: second.id, relationship_id: existing?.id, reason, payload: JSON.stringify(relationship ? { relationship } : { snapshot: existing }) });
    });
  }
  endRelationship(actor: AccountRow, relationshipId: string, value: unknown) {
    const body = object(value); keys(body, ['endDate']);
    const row = this.relationship(relationshipId);
    if (row.type !== 'spouse' || row.status !== 'current') fail(409, 'Only a current spouse relationship can be ended.');
    if (!this.context.controls(actor, this.context.person(row.from_id)) && !this.context.controls(actor, this.context.person(row.to_id))) fail(403, 'Only a controller of either person may end this relationship.');
    const end = date(body.endDate, 'End date');
    if (end && row.start_date && end < row.start_date) fail(400, 'End date must not precede start date.');
    return transaction(this.db, () => {
      this.run("UPDATE relationships SET status='past',end_date=? WHERE id=?", end, row.id);
      for (const recipient of new Set([this.controller(row.from_id), this.controller(row.to_id)])) {
        if (recipient && recipient !== actor.id) this.notify(recipient, row.from_id, row.to_id, null, 'A spouse relationship was marked past');
      }
      return { id: row.id, type: row.type, fromId: row.from_id, toId: row.to_id, status: 'past', startDate: row.start_date, endDate: end };
    });
  }
  decide(actor: AccountRow, proposalId: string, value: unknown) {
    const body = object(value); keys(body, ['action', 'explanation', 'resolution']);
    const row = this.one<ProposalRow>('SELECT * FROM proposals WHERE id=?', proposalId);
    if (!row) fail(404, 'Proposal not found.');
    const flags = this.projectProposal(actor, row);
    const explanation = text(body.explanation ?? '', 'Explanation', 500);
    let status: Proposal['status'];
    if (body.action === 'approve' || body.action === 'decline') {
      if (!flags.canDecide) fail(403, 'Only the current recipient can decide this pending proposal.');
      status = body.action === 'approve' ? 'approved' : 'declined';
    } else if (body.action === 'cancel') {
      if (!flags.canCancel) fail(403, 'Only the current proposer controller can cancel a pending proposal.');
      status = 'cancelled';
    } else if (body.action === 'escalate') {
      if (!flags.canEscalate) fail(403, 'Only a refused correction may be escalated by its current proposer controller.');
      status = 'escalated';
    } else if (body.action === 'resolve') {
      if (!flags.canResolve) fail(403, 'Only the administrator can resolve an escalated correction.');
      if (body.resolution !== 'approve' && body.resolution !== 'decline') fail(400, 'Choose an approval or refusal resolution.');
      status = body.resolution === 'approve' ? 'approved' : 'declined';
    } else fail(400, 'Choose approve, decline, cancel, escalate or resolve.');
    return transaction(this.db, () => {
      if (status === 'approved') this.apply(actor, row);
      const labels: Record<string, string> = { approve: 'Approved', decline: 'Declined', cancel: 'Cancelled', escalate: 'Escalated', resolve: 'Administrator resolution' };
      const entry = explanation ? `${labels[body.action as string]}: ${explanation}` : '';
      const combined = [row.explanation, entry].filter(Boolean).join('\n');
      this.run('UPDATE proposals SET status=?,explanation=? WHERE id=?', status, combined, row.id);
      for (const recipient of new Set([this.controller(row.proposer_person_id), this.recipient(row)])) {
        if (recipient && recipient !== actor.id) this.notify(recipient, row.person_id, row.other_person_id, row.business_id, `A ${row.type} proposal was ${status}`);
      }
      return this.projectProposal(actor, this.one<ProposalRow>('SELECT * FROM proposals WHERE id=?', row.id)!);
    });
  }
  private apply(actor: AccountRow, row: ProposalRow) {
    const payload = JSON.parse(row.payload);
    if (row.type === 'family') {
      if (!this.controller(row.proposer_person_id) || !this.recipient(row)) fail(409, 'Both records need a current controller.');
      if (row.action === 'add') this.context.insertRelationship(actor, payload.relationship);
      else {
        const current = this.relationship(row.relationship_id!);
        if (JSON.stringify(current) !== JSON.stringify(payload.snapshot)) fail(409, 'The relationship changed; submit a new correction.');
        this.run('DELETE FROM relationships WHERE id=?', current.id);
      }
    } else {
      if (!actor.subscriber) fail(403, 'Subscription is required to confirm business associations or roles.');
      this.eligiblePerson(row.person_id);
      if (row.action === 'associate') {
        if (this.one("SELECT id FROM associations WHERE person_id=? AND business_id=? AND status='active'", row.person_id, row.business_id!)) fail(409, 'An active association already exists.');
        this.run("INSERT INTO associations(id,person_id,business_id,role,visibility,status) VALUES(?,?,?,?,'hidden','active')", id('association'), row.person_id, row.business_id!, payload.role);
      } else {
        const association = this.association(row.association_id!);
        if (association.status !== 'active') fail(409, 'The association has ended.');
        this.run('UPDATE associations SET role=? WHERE id=?', payload.role, association.id);
      }
    }
  }
  private business(businessId: string) {
    const business = this.one<BusinessRow>('SELECT * FROM businesses WHERE id=?', businessId);
    if (!business) fail(404, 'Business not found.');
    return business;
  }
  private eligiblePerson(personId: string) {
    const person = this.context.person(personId);
    if (!person.account_id || person.birth_year === null || new Date().getUTCFullYear() - person.birth_year <= 18) fail(400, 'Business associations require an established adult with a member account.');
    return person;
  }
  private association(associationId: string) {
    const association = this.one<AssociationRow>('SELECT * FROM associations WHERE id=?', associationId);
    if (!association) fail(404, 'Association not found.');
    return association;
  }
  private participant(actor: AccountRow, row: AssociationRow) {
    return this.controller(row.person_id) === actor.id || this.business(row.business_id).manager_id === actor.id;
  }
  associations(actor: AccountRow, personId?: string, businessId?: string): Association[] {
    return this.all<AssociationRow>('SELECT * FROM associations ORDER BY rowid DESC').filter(row => {
      if (personId && row.person_id !== personId || businessId && row.business_id !== businessId) return false;
      if (this.participant(actor, row)) return true;
      return row.status === 'active' && row.visibility !== 'hidden' && !this.context.project(actor, this.context.person(row.person_id)).identityHidden && !this.context.project(actor, this.context.person(this.context.actor(this.business(row.business_id).manager_id).person_id)).identityHidden;
    }).map(row => {
      const managed = this.participant(actor, row); const person = this.context.person(row.person_id); const business = this.business(row.business_id);
      return { id: row.id, personId: row.person_id, personLabel: this.context.project(actor, person).displayName,
        businessId: business.id, businessName: business.name, role: managed || row.visibility === 'role' ? row.role : '', visibility: row.visibility, status: row.status,
        canManage: managed, canSetVisibility: this.controller(row.person_id) === actor.id && row.status === 'active',
        canProposeRole: managed && !!actor.subscriber && row.status === 'active', canEnd: managed && row.status === 'active' };
    });
  }
  associationProposal(actor: AccountRow, value: unknown) {
    const body = object(value); keys(body, ['personId', 'businessId', 'role']);
    if (!actor.subscriber) fail(403, 'Subscription is required to propose a business association.');
    const person = this.eligiblePerson(text(body.personId, 'Person', 100, true));
    const business = this.business(text(body.businessId, 'Business', 100, true));
    if (person.account_id !== actor.id && business.manager_id !== actor.id) fail(403, 'Only the person or business manager may propose an association.');
    const role = text(body.role ?? '', 'Job role', 160);
    if (this.one("SELECT id FROM associations WHERE person_id=? AND business_id=? AND status='active'", person.id, business.id)) fail(409, 'An active association already exists.');
    if (this.one("SELECT id FROM proposals WHERE type='business' AND action='associate' AND person_id=? AND business_id=? AND status='pending'", person.id, business.id)) fail(409, 'An association proposal is already pending.');
    return this.insertProposal(actor, { type: 'business', action: 'associate', person_id: person.id, business_id: business.id, proposer_person_id: actor.id === person.account_id ? person.id : actor.person_id, payload: JSON.stringify({ role }) });
  }
  roleProposal(actor: AccountRow, associationId: string, value: unknown) {
    const body = object(value); keys(body, ['role', 'reason']);
    const association = this.association(associationId);
    if (!this.participant(actor, association)) fail(403, 'Only the person or business manager may propose a role.');
    if (!actor.subscriber) fail(403, 'Subscription is required to propose job-role changes.');
    if (association.status !== 'active') fail(409, 'The association has ended.');
    this.eligiblePerson(association.person_id);
    const role = text(body.role, 'Job role', 160);
    const reason = text(body.reason ?? '', 'Reason', 500);
    if (this.one("SELECT id FROM proposals WHERE association_id=? AND status='pending'", association.id)) fail(409, 'A role proposal is already pending.');
    return this.insertProposal(actor, { type: 'business', action: 'role', person_id: association.person_id, business_id: association.business_id, association_id: association.id,
      proposer_person_id: this.controller(association.person_id) === actor.id ? association.person_id : actor.person_id, reason, payload: JSON.stringify({ role }) });
  }
  changeAssociation(actor: AccountRow, associationId: string, value: unknown) {
    const body = object(value); keys(body, ['action', 'visibility']);
    const association = this.association(associationId);
    if (!this.participant(actor, association)) fail(403, 'Only the person or manager may manage this association.');
    if (association.status !== 'active') fail(409, 'The association has ended.');
    if (body.action === 'visibility') {
      if (this.controller(association.person_id) !== actor.id) fail(403, 'Only the person controls association visibility.');
      if (body.visibility !== 'hidden' && body.visibility !== 'associate' && body.visibility !== 'role') fail(400, 'Choose Hidden, Associate or Role.');
      const ranks = { hidden: 0, associate: 1, role: 2 };
      if (ranks[body.visibility] > ranks[association.visibility] && !actor.subscriber) fail(403, 'Subscription is required to reveal more association information.');
      this.run('UPDATE associations SET visibility=? WHERE id=?', body.visibility, association.id);
    } else if (body.action === 'end') {
      transaction(this.db, () => {
        this.run("UPDATE associations SET status='ended',visibility='hidden' WHERE id=?", association.id);
        this.run("UPDATE proposals SET status='cancelled',explanation='The association ended before the role change was confirmed.' WHERE association_id=? AND status='pending'", association.id);
        for (const recipient of new Set([this.controller(association.person_id), this.business(association.business_id).manager_id])) {
          if (recipient && recipient !== actor.id) this.notify(recipient, association.person_id, null, association.business_id, 'A business association ended');
        }
      });
    } else fail(400, 'Choose visibility or end.');
    return this.associations(actor).find(row => row.id === association.id)!;
  }
}
