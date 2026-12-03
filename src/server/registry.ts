import { createHash, randomUUID } from 'node:crypto';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { CreatedRelative, FamilyConnection } from '../shared/contracts';
import type { RegistryId } from '../shared/registry-contracts';
import { APP_VERSION, type Account, type Person, type PersonInput, type Relationship, type AccessRequest, type RestrictedField, type Business, type BusinessInput, type Family, type Insights, type Bootstrap } from '../shared/contracts';
import { openDatabase, resetDatabase, transaction, PLACES } from './database';
import { boolean, date, fail, keys, object, text } from './validation';
import { ConsentWorkflow } from './consent';
import { WorkRegistry } from './work';
import { PUBLIC_ACTOR_ID } from './public-baseline';
import { OVERSEAS_RESIDENCES } from './population-seed';
import { describePath, recordedPath } from './family-connection';
import type { Grant, Inbox } from '../shared/consent-contracts';
import type { VisualBusiness, VisualisationSnapshot, VisualPerson } from '../shared/visualisation-contracts';

export interface PersonRow { id: string; display_name: string; birth_year: number | null; is_child: number; residence: string; home_area: string; birthplace: string; email: string; phone: string; steward_id: string | null; account_id: string | null; skills: string | null; available: number | null }
export interface AccountRow { id: string; person_id: string; label: string; admin: number; subscriber: number; scenario: string | null }
interface RelationshipRow { id: string; type: 'parent' | 'spouse'; from_id: string; to_id: string; status: 'current' | 'past'; start_date: string | null; end_date: string | null }
interface RequestRow { bundle_id: string | null; id: string; person_id: string; requester_id: string; field: RestrictedField; reason: string; status: AccessRequest['status'] }
interface BusinessRow { id: string; manager_id: string; name: string; category: string; description: string; location: string; available: number }
const peopleQuery = `SELECT p.*, a.id AS account_id, f.skills, f.available FROM people p LEFT JOIN accounts a ON a.person_id=p.id LEFT JOIN professions f ON f.person_id=p.id`;
const ancestry = `WITH RECURSIVE descendants(root,id) AS (SELECT from_id,to_id FROM relationships WHERE type='parent' UNION SELECT d.root,r.to_id FROM descendants d JOIN relationships r ON r.from_id=d.id WHERE r.type='parent')`;
const personFields = ['displayName', 'birthYear', 'isChild', 'residence', 'homeArea', 'birthplace', 'email', 'phone'];
const businessFields = ['name', 'category', 'description', 'location', 'available'];
const restrictedFields: RestrictedField[] = ['email', 'phone', 'identity'];
const id = (prefix: string) => `${prefix}-${randomUUID()}`;
const isVisitorAccount = (id: unknown): id is string => typeof id === 'string' && id.startsWith('demo-account-');

/** Owns persisted registry behavior and all actor-specific projections. */
export class Registry {
  private db: DatabaseSync;
  readonly consent: ConsentWorkflow;
  readonly work: WorkRegistry;
  constructor(path: string, profile?: RegistryId, private publicDemo = false) {
    this.db = openDatabase(path, profile, publicDemo);
    this.work = new WorkRegistry(this.db, { people: actor => this.people(actor), businesses: actor => this.businesses(actor) });
    this.consent = new ConsentWorkflow(this.db, {
      person: personId => this.personRow(personId), actor: actorId => this.actor(actorId),
      project: (actor, person) => this.project(actor, person),
      controls: (actor, person) => this.controls(actor, person),
      accountLabel: (actor, account) => this.account(actor, account).label,
      insertRelationship: (actor, value) => this.insertRelationship(actor, value, false),
    });
  }
  close() { this.db.close(); }
  private all<T>(sql: string, ...parameters: SQLInputValue[]): T[] { return this.db.prepare(sql).all(...parameters) as unknown as T[]; }
  private one<T>(sql: string, ...parameters: SQLInputValue[]): T | undefined { return this.db.prepare(sql).get(...parameters) as unknown as T | undefined; }
  private run(sql: string, ...parameters: SQLInputValue[]) { return this.db.prepare(sql).run(...parameters); }
  actor(actorId: unknown): AccountRow {
    if (typeof actorId !== 'string') fail(401, 'Choose a valid demo account.');
    const actor = this.one<AccountRow>('SELECT * FROM accounts WHERE id=?', actorId);
    if (!actor) fail(401, 'Choose a valid demo account.');
    return actor;
  }
  publicActor(requestedId: unknown) {
    // Only accounts created in this visitor's captured registry can replace Henry.
    return this.actor(isVisitorAccount(requestedId) ? requestedId : PUBLIC_ACTOR_ID);
  }
  private personRow(personId: string): PersonRow {
    const person = this.one<PersonRow>(`${peopleQuery} WHERE p.id=?`, personId);
    if (!person) fail(404, 'Person not found.');
    return person;
  }
  private controls(actor: AccountRow, person: PersonRow): boolean { return !!actor.admin || (person.account_id ? person.account_id === actor.id : person.steward_id === actor.id); }
  private editable(actor: AccountRow, person: PersonRow) { if (!this.controls(actor, person)) fail(403, 'This record belongs to another account or steward.'); }
  // Year-only dates cannot establish adulthood during the year of the 18th birthday.
  private isMinor(person: Pick<PersonRow, 'birth_year' | 'is_child'>): boolean { return person.birth_year === null ? !!person.is_child : new Date().getUTCFullYear() - person.birth_year <= 18; }
  private granted(actor: AccountRow, person: PersonRow, field: RestrictedField): boolean {
    return this.controls(actor, person) || !!this.one('SELECT id FROM grants WHERE person_id=? AND recipient_id=? AND field=?', person.id, actor.id, field);
  }
  private identity(actor: AccountRow, person: PersonRow): VisualPerson {
    const hidden = this.isMinor(person) && !this.granted(actor, person, 'identity');
    return {
      id: person.id, displayName: hidden ? 'Private minor' : person.display_name, identityHidden: hidden,
      birthYear: hidden ? null : person.birth_year,
      residence: hidden ? null : person.residence, homeArea: hidden ? null : person.home_area,
      birthplace: hidden ? null : person.birthplace,
      skills: hidden ? null : JSON.parse(person.skills ?? '[]'),
    };
  }
  private project(actor: AccountRow, person: PersonRow): Person {
    const { id, displayName, identityHidden, birthYear, residence, homeArea, birthplace, skills } = this.identity(actor, person);
    const restricted = restrictedFields.filter(field => field === 'identity' ? identityHidden : !this.granted(actor, person, field));
    const result: Person = { id, displayName, identityHidden, accountId: identityHidden ? null : person.account_id, canEdit: this.controls(actor, person), restricted };
    if (!identityHidden) Object.assign(result, { birthYear, isChild: !!person.is_child, residence, homeArea, birthplace, skills, available: !!person.available });
    if (this.controls(actor, person)) result.stewardId = person.steward_id;
    if (this.granted(actor, person, 'email')) result.email = person.email;
    if (this.granted(actor, person, 'phone')) result.phone = person.phone;
    return result;
  }
  private account(actor: AccountRow, row: AccountRow): Account {
    const person = this.project(actor, this.personRow(row.person_id));
    return { id: row.id, personId: row.person_id, label: person.identityHidden ? 'Private minor account' : person.displayName, admin: !!row.admin, subscriber: !!row.subscriber, scenario: row.scenario };
  }
  bootstrap(actor: AccountRow): Bootstrap {
    const baselineVersion = this.one<{value:string}>("SELECT value FROM meta WHERE key='baseline_version'")!.value;
    const population = this.one<{value:string}>("SELECT value FROM meta WHERE key='registry_profile'")?.value === 'population';
    const accounts = this.all<AccountRow>('SELECT * FROM accounts ORDER BY scenario IS NULL, label,id').map(row => this.account(actor, row));
    const demo = this.publicDemo ? {
      henryPersonId: this.actor(PUBLIC_ACTOR_ID).person_id,
      demoAccounts: accounts.filter(account => account.id === PUBLIC_ACTOR_ID || isVisitorAccount(account.id)),
    } : undefined;
    return { ...demo, version: APP_VERSION, baselineVersion, actor: this.account(actor, actor), accounts, counts: { people: Number(this.one<{count:number}>('SELECT count(*) AS count FROM people')!.count), accounts: accounts.length, businesses: this.businesses(actor).length }, places: population ? [...new Set([...PLACES, ...OVERSEAS_RESIDENCES])] : PLACES };
  }
  people(actor: AccountRow, query = '', professionals = false, available = false): Person[] {
    const search = query.trim().toLocaleLowerCase();
    return this.all<PersonRow>(`${peopleQuery} ORDER BY p.display_name,p.id`).map(row => this.project(actor, row)).filter(person => {
      if (professionals && (person.identityHidden || !person.skills?.length || (available && !person.available))) return false;
      if (!search) return true;
      return !person.identityHidden && [person.displayName, person.residence, person.homeArea, ...(person.skills ?? [])].some(value => value?.toLocaleLowerCase().includes(search));
    });
  }
  person(actor: AccountRow, personId: string) { return this.project(actor, this.personRow(personId)); }
  private personInput(value: unknown, previous?: PersonRow): PersonInput {
    const body = object(value); keys(body, personFields);
    const existing: PersonInput = previous ? { displayName: previous.display_name, birthYear: previous.birth_year, isChild: !!previous.is_child, residence: previous.residence, homeArea: previous.home_area, birthplace: previous.birthplace, email: previous.email, phone: previous.phone } : { displayName: '', birthYear: null, isChild: false, residence: '', homeArea: '', birthplace: '', email: '', phone: '' };
    const merged = { ...existing, ...body };
    const birthYear = merged.birthYear;
    if (birthYear !== null && (typeof birthYear !== 'number' || !Number.isInteger(birthYear) || birthYear < 1900 || birthYear > new Date().getUTCFullYear())) fail(400, 'Birth year must be a whole year from 1900 to the current year, or unknown.');
    const email = text(merged.email, 'Email', 254);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email or leave it empty.');
    return { displayName: text(merged.displayName, 'Display name', 160, true), birthYear: birthYear as number | null, isChild: boolean(merged.isChild, 'Child status'), residence: text(merged.residence, 'Residence'), homeArea: text(merged.homeArea, 'Home area'), birthplace: text(merged.birthplace, 'Birthplace'), email, phone: text(merged.phone, 'Phone', 80) };
  }
  private insertPerson(actor: AccountRow, input: PersonInput): string {
    const personId = id('person');
    this.run('INSERT INTO people(id,display_name,birth_year,is_child,residence,home_area,birthplace,email,phone,steward_id) VALUES(?,?,?,?,?,?,?,?,?,?)', personId, input.displayName, input.birthYear, +input.isChild, input.residence, input.homeArea, input.birthplace, input.email, input.phone, actor.id);
    return personId;
  }
  createPerson(actor: AccountRow, value: unknown): Person { return this.person(actor, this.insertPerson(actor, this.personInput(value))); }
  updatePerson(actor: AccountRow, personId: string, value: unknown): Person {
    const previous = this.personRow(personId); this.editable(actor, previous);
    const input = this.personInput(value, previous);
    if ((input.birthYear === null || new Date().getUTCFullYear() - input.birthYear <= 18) && this.one("SELECT id FROM associations WHERE person_id=? AND status='active'", personId)) fail(400, 'End business associations before changing an established adult age to a minor or unknown age.');
    if ((previous.is_child || this.isMinor(previous)) && input.birthYear === null && !input.isChild) fail(400, 'Establish an adult birth year before clearing uncertain-age child status.');
    if (this.isMinor({ birth_year: input.birthYear, is_child: +input.isChild }) && this.one("SELECT id FROM relationships WHERE type='spouse' AND (from_id=? OR to_id=?)", personId, personId)) fail(400, 'Remove spouse links before changing this record to a minor or uncertain-age child.');
    // Changing age may invalidate parent chronology. Reject rather than corrupt shared links.
    const parents = this.all<{birth_year:number|null}>(`SELECT p.birth_year FROM relationships r JOIN people p ON p.id=r.from_id WHERE r.type='parent' AND r.to_id=?`, personId);
    const children = this.all<{birth_year:number|null}>(`SELECT p.birth_year FROM relationships r JOIN people p ON p.id=r.to_id WHERE r.type='parent' AND r.from_id=?`, personId);
    if (input.birthYear !== null && (parents.some(p => p.birth_year !== null && p.birth_year >= input.birthYear!) || children.some(p => p.birth_year !== null && p.birth_year <= input.birthYear!))) fail(400, 'A parent must be older than their child.');
    this.run('UPDATE people SET display_name=?,birth_year=?,is_child=?,residence=?,home_area=?,birthplace=?,email=?,phone=? WHERE id=?', input.displayName, input.birthYear, +input.isChild, input.residence, input.homeArea, input.birthplace, input.email, input.phone, personId);
    return this.person(actor, personId);
  }
  createAccount(actor: AccountRow, value: unknown): Account {
    const body = object(value); keys(body, ['personId', 'person']);
    if ((body.personId === undefined) === (body.person === undefined)) fail(400, 'Choose one existing person or create one new person.');
    return transaction(this.db, () => {
      const personId = body.personId === undefined ? this.insertPerson(actor, this.personInput(body.person)) : text(body.personId, 'Person', 100, true);
      const person = this.personRow(personId);
      if (person.account_id) fail(409, 'This person already has an account.');
      if (this.project(actor, person).identityHidden) fail(403, 'Ask the record steward or administrator to create this account.');
      if (this.publicDemo && body.personId !== undefined) this.editable(actor, person);
      const accountId = id(this.publicDemo ? 'demo-account' : 'account');
      this.run('INSERT INTO accounts(id,person_id,label,admin,subscriber,scenario) VALUES(?,?,?,0,0,NULL)', accountId, personId, person.display_name);
      this.run('UPDATE people SET steward_id=NULL WHERE id=?', personId);
      return this.account(actor, this.actor(accountId));
    });
  }
  subscription(actor: AccountRow, accountId: string, value: unknown): Account {
    const target = this.actor(accountId);
    if (actor.id !== target.id && !actor.admin) fail(403, 'Only your own subscription may be changed.');
    const body = object(value); keys(body, ['subscriber']);
    const subscriber = boolean(body.subscriber, 'Subscription');
    this.run('UPDATE accounts SET subscriber=? WHERE id=?', +subscriber, target.id);
    return this.account(actor, this.actor(target.id));
  }
  steward(actor: AccountRow, personId: string, value: unknown): Person {
    if (!actor.admin) fail(403, 'Only the demo administrator may reassign stewardship.');
    const person = this.personRow(personId);
    if (person.account_id) fail(409, 'An account holder controls this record.');
    const body = object(value); keys(body, ['stewardId']);
    const steward = this.actor(text(body.stewardId, 'Steward account', 100, true));
    this.run('UPDATE people SET steward_id=? WHERE id=?', steward.id, personId);
    return this.person(actor, personId);
  }
  private relation(row: RelationshipRow): Relationship { return { id: row.id, type: row.type, fromId: row.from_id, toId: row.to_id, status: row.status, startDate: row.start_date, endDate: row.end_date }; }
  addRelationship(actor: AccountRow, value: unknown): Relationship {
    return transaction(this.db, () => this.insertRelationship(actor, value));
  }
  createRelative(actor: AccountRow, personId: string, value: unknown): CreatedRelative {
    const anchor = this.personRow(personId);
    this.editable(actor, anchor);
    const body = object(value); keys(body, ['kind', 'person', 'status', 'startDate', 'endDate']);
    if (body.kind !== 'parent' && body.kind !== 'child' && body.kind !== 'spouse') fail(400, 'Choose parent, child or spouse.');
    if (body.kind !== 'spouse' && (body.startDate != null && body.startDate !== '' || body.endDate != null && body.endDate !== '')) fail(400, 'Parent and child links in this flow do not use dates.');
    const input = this.personInput(body.person);
    return transaction(this.db, () => {
      const relativeId = this.insertPerson(actor, input);
      const relationship = this.insertRelationship(actor, {
        type: body.kind === 'spouse' ? 'spouse' : 'parent',
        fromId: body.kind === 'parent' ? relativeId : anchor.id,
        toId: body.kind === 'parent' ? anchor.id : relativeId,
        status: body.status, startDate: body.startDate, endDate: body.endDate,
      });
      return { person: this.person(actor, relativeId), relationship };
    });
  }
  private insertRelationship(actor: AccountRow, value: unknown, requireAuthority = true): Relationship {
    const body = object(value); keys(body, ['type', 'fromId', 'toId', 'status', 'startDate', 'endDate']);
    if (body.type !== 'parent' && body.type !== 'spouse') fail(400, 'Choose parent or spouse relationship.');
    if (body.status !== 'current' && body.status !== 'past') fail(400, 'Choose current or past status.');
    const from = this.personRow(text(body.fromId, 'First person', 100, true));
    const to = this.personRow(text(body.toId, 'Second person', 100, true));
    if (requireAuthority) { this.editable(actor, from); this.editable(actor, to); }
    if (from.id === to.id) fail(400, 'A person cannot be related to themselves.');
    const start = date(body.startDate, 'Start date'); const end = date(body.endDate, 'End date');
    if (start && end && end < start) fail(400, 'End date must not precede start date.');
    if (body.status === 'current' && end) fail(400, 'A current relationship cannot have an end date.');
    if (body.type === 'parent' && (body.status !== 'current' || end)) fail(400, 'Parent-child links remain current.');
    if (body.type === 'parent' && from.birth_year !== null && to.birth_year !== null && from.birth_year >= to.birth_year) fail(400, 'A parent must be older than their child.');
    if (body.type === 'parent' && to.birth_year === null && this.one("SELECT id FROM relationships WHERE type='spouse' AND (from_id=? OR to_id=?)", to.id, to.id)) fail(400, 'Establish an adult birth year before linking an uncertain-age child with spouse records.');
    const duplicate = body.type === 'spouse' ? this.one(`SELECT id FROM relationships WHERE type='spouse' AND ((from_id=? AND to_id=?) OR (from_id=? AND to_id=?))`, from.id, to.id, to.id, from.id) : this.one(`SELECT id FROM relationships WHERE type='parent' AND from_id=? AND to_id=?`, from.id, to.id);
    if (duplicate) fail(409, 'This relationship is already recorded.');
    if (body.type === 'parent') {
      const cycle = this.one(`WITH RECURSIVE descendants(id) AS (SELECT to_id FROM relationships WHERE type='parent' AND from_id=? UNION SELECT r.to_id FROM relationships r JOIN descendants d ON r.from_id=d.id WHERE r.type='parent') SELECT id FROM descendants WHERE id=?`, to.id, from.id);
      if (cycle) fail(400, 'This parent-child link would create an ancestry cycle.');
    }
    if (body.type === 'spouse') {
      if (this.isMinor(from) || this.isMinor(to)) fail(400, 'Spouse links require established adult records.');
      const ancestor = this.one(`${ancestry} SELECT id FROM descendants WHERE (root=? AND id=?) OR (root=? AND id=?)`, from.id, to.id, to.id, from.id);
      if (ancestor) fail(400, 'A spouse cannot be a direct ancestor or descendant.');
    }
    const relationId = id('relationship');
    this.run('INSERT INTO relationships(id,type,from_id,to_id,status,start_date,end_date) VALUES(?,?,?,?,?,?,?)', relationId, body.type as string, from.id, to.id, body.status as string, start, end);
    if (body.type === 'parent') {
      const invalidSpouse = this.one(`${ancestry} SELECT s.id FROM relationships s JOIN descendants d ON (s.from_id=d.root AND s.to_id=d.id) OR (s.to_id=d.root AND s.from_id=d.id) WHERE s.type='spouse' LIMIT 1`);
      if (invalidSpouse) fail(400, 'This ancestry link would make existing spouses ancestors or descendants.');
    }
    if (body.type === 'parent' && to.birth_year === null) this.run('UPDATE people SET is_child=1 WHERE id=?', to.id);
    return this.relation(this.one<RelationshipRow>('SELECT * FROM relationships WHERE id=?', relationId)!);
  }
  deleteRelationship(actor: AccountRow, relationshipId: string): {ok:true} {
    const relationship = this.one<RelationshipRow>('SELECT * FROM relationships WHERE id=?', relationshipId);
    if (!relationship) fail(404, 'Relationship not found.');
    this.editable(actor, this.personRow(relationship.from_id)); this.editable(actor, this.personRow(relationship.to_id));
    this.run('DELETE FROM relationships WHERE id=?', relationshipId); return { ok: true };
  }
  family(actor: AccountRow, personId: string): Family {
    this.personRow(personId);
    const all = this.all<RelationshipRow>('SELECT * FROM relationships ORDER BY id');
    const seen = new Set([personId]); let frontier = new Set([personId]);
    for (let depth = 0; depth < 2; depth++) {
      const next = new Set<string>();
      for (const relation of all) {
        if (frontier.has(relation.from_id) && !seen.has(relation.to_id)) next.add(relation.to_id);
        if (frontier.has(relation.to_id) && !seen.has(relation.from_id)) next.add(relation.from_id);
      }
      next.forEach(person => seen.add(person)); frontier = next;
    }
    return { people: [...seen].map(person => this.person(actor, person)), relationships: all.filter(row => seen.has(row.from_id) && seen.has(row.to_id)).map(row => this.relation(row)) };
  }
  connectionToHenry(actor: AccountRow, personId: string): FamilyConnection {
    this.personRow(personId);
    const henry = this.actor(PUBLIC_ACTOR_ID).person_id;
    const steps = recordedPath(this.familyLinks(), henry, personId);
    if (!steps) return { term: null, path: [] };
    const path = [{ id: henry, via: null }, ...steps].map(({ id, via }) => {
      const { displayName, identityHidden } = this.identity(actor, this.personRow(id));
      return { id, displayName, identityHidden, via };
    });
    return { term: describePath(steps.map(step => step.via)), path };
  }
  private familyLinks(): Relationship[] {
    // The visualisation permits anonymous nodes and their recorded links. Each
    // reader projects node labels separately with the actor's current grants.
    return this.all<RelationshipRow>('SELECT * FROM relationships ORDER BY id').map(row => this.relation(row));
  }
  private request(actor: AccountRow, row: RequestRow): AccessRequest {
    const person = this.personRow(row.person_id); const requester = this.actor(row.requester_id);
    return { id: row.id, personId: row.person_id, personLabel: this.project(actor, person).displayName, requesterId: row.requester_id, requesterLabel: this.account(actor, requester).label, field: row.field, bundleId: row.bundle_id ?? row.id, reason: row.reason, status: row.status, canDecide: this.controls(actor, person) };
  }
  requests(actor: AccountRow): AccessRequest[] {
    return this.all<RequestRow>('SELECT * FROM requests ORDER BY rowid DESC').filter(row => row.requester_id === actor.id || this.controls(actor, this.personRow(row.person_id))).map(row => this.request(actor, row));
  }
  createRequest(actor: AccountRow, value: unknown): AccessRequest {
    const body = object(value); keys(body, ['personId', 'field', 'reason']);
    const person = this.personRow(text(body.personId, 'Person', 100, true));
    if (!restrictedFields.includes(body.field as RestrictedField)) fail(400, 'Choose email, phone or identity.');
    const field = body.field as RestrictedField;
    if (this.granted(actor, person, field) || (field === 'identity' && !this.isMinor(person))) fail(409, 'You already have access to this field.');
    const reason = text(body.reason, 'Request reason', 500, true);
    const previous = this.one<RequestRow>('SELECT * FROM requests WHERE person_id=? AND requester_id=? AND field=?', person.id, actor.id, field);
    if (previous?.status === 'pending') fail(409, 'A request for this field is already pending.');
    const requestId = previous?.id ?? id('request');
    if (previous) this.run('UPDATE requests SET reason=?,status=? WHERE id=?', reason, 'pending', requestId);
    else this.run('INSERT INTO requests(id,person_id,requester_id,field,reason,status) VALUES(?,?,?,?,?,?)', requestId, person.id, actor.id, field, reason, 'pending');
    return this.request(actor, this.one<RequestRow>('SELECT * FROM requests WHERE id=?', requestId)!);
  }
  decideRequest(actor: AccountRow, requestId: string, value: unknown): AccessRequest {
    const row = this.one<RequestRow>('SELECT * FROM requests WHERE id=?', requestId);
    if (!row) fail(404, 'Request not found.');
    this.editable(actor, this.personRow(row.person_id));
    const body = object(value); keys(body, ['status']);
    if (body.status !== 'approved' && body.status !== 'denied' && body.status !== 'revoked') fail(400, 'Choose approval, denial or revocation.');
    if (body.status === 'revoked' ? row.status !== 'approved' : row.status !== 'pending') fail(409, 'This request has changed; refresh before deciding.');
    transaction(this.db, () => {
      this.run('UPDATE requests SET status=? WHERE id=?', body.status as string, requestId);
      if (body.status === 'approved') this.run("INSERT INTO grants(id,person_id,recipient_id,field,source) VALUES(?,?,?,?,'request') ON CONFLICT(person_id,recipient_id,field) DO NOTHING", requestId, row.person_id, row.requester_id, row.field);
      if (body.status === 'revoked') this.run('DELETE FROM grants WHERE person_id=? AND recipient_id=? AND field=?', row.person_id, row.requester_id, row.field);
    });
    return this.request(actor, this.one<RequestRow>('SELECT * FROM requests WHERE id=?', requestId)!);
  }
  createRequestBundle(actor: AccountRow, value: unknown): AccessRequest[] {
    const body = object(value); keys(body, ['personId', 'fields', 'reason']);
    const fields = this.accessFields(body.fields); const bundleId = id('bundle');
    return transaction(this.db, () => fields.map(field => {
      const row = this.createRequest(actor, { personId: body.personId, field, reason: body.reason });
      this.run('UPDATE requests SET bundle_id=? WHERE id=?', bundleId, row.id);
      return { ...row, bundleId };
    }));
  }
  private accessFields(value: unknown): RestrictedField[] {
    if (!Array.isArray(value) || !value.length || value.length > 3 || new Set(value).size !== value.length || value.some(field => !restrictedFields.includes(field))) fail(400, 'Choose distinct email, phone or identity fields.');
    return value as RestrictedField[];
  }
  grants(actor: AccountRow): Grant[] {
    return this.all<{id:string;person_id:string;recipient_id:string;field:RestrictedField;source:'request'|'proactive'}>('SELECT * FROM grants ORDER BY rowid DESC')
      .filter(row => row.recipient_id === actor.id || this.controls(actor, this.personRow(row.person_id)))
      .map(row => ({ id: row.id, personId: row.person_id, personLabel: this.project(actor, this.personRow(row.person_id)).displayName, recipientId: row.recipient_id, recipientLabel: this.account(actor, this.actor(row.recipient_id)).label, field: row.field, source: row.source, canRevoke: this.controls(actor, this.personRow(row.person_id)) }));
  }
  createGrants(actor: AccountRow, value: unknown): Grant[] {
    const body = object(value); keys(body, ['personId', 'recipientId', 'fields']);
    const person = this.personRow(text(body.personId, 'Person', 100, true)); this.editable(actor, person);
    const recipient = this.actor(text(body.recipientId, 'Recipient', 100, true));
    const fields = this.accessFields(body.fields);
    if (fields.some(field => this.granted(recipient, person, field) || (field === 'identity' && !this.isMinor(person)))) fail(409, 'The recipient already has access to a selected field.');
    const ids: string[] = [];
    transaction(this.db, () => {
      for (const field of fields) {
        const grantId = id('grant'); ids.push(grantId);
        this.run("INSERT INTO grants(id,person_id,recipient_id,field,source) VALUES(?,?,?,?,'proactive')", grantId, person.id, recipient.id, field);
        this.run("UPDATE requests SET status='approved' WHERE person_id=? AND requester_id=? AND field=? AND status='pending'", person.id, recipient.id, field);
      }
      this.consent.notify(recipient.id, person.id, null, null, 'Information was proactively shared with you');
    });
    return this.grants(actor).filter(grant => ids.includes(grant.id));
  }
  revokeGrants(actor: AccountRow, value: unknown) {
    const body = object(value); keys(body, ['ids']);
    if (!Array.isArray(body.ids) || !body.ids.length || body.ids.length > 5000 || body.ids.some(item => typeof item !== 'string') || new Set(body.ids).size !== body.ids.length) fail(400, 'Choose distinct active grant IDs.');
    return transaction(this.db, () => {
      for (const grantId of body.ids as string[]) {
        const row = this.one<{person_id:string;recipient_id:string;field:RestrictedField}>('SELECT * FROM grants WHERE id=?', grantId);
        if (!row) fail(409, 'A selected grant has changed; refresh the preview.');
        this.editable(actor, this.personRow(row.person_id));
        this.run('DELETE FROM grants WHERE id=?', grantId);
        this.run("UPDATE requests SET status='revoked' WHERE person_id=? AND requester_id=? AND field=? AND status='approved'", row.person_id, row.recipient_id, row.field);
      }
      return { ok: true };
    });
  }
  inbox(actor: AccountRow): Inbox {
    const access = this.requests(actor).map(row => {
      const person = this.personRow(row.personId);
      return { ...row, canDecide: (person.account_id ?? person.steward_id) === actor.id };
    });
    const proposals = this.consent.proposals(actor);
    const bundles = new Set(access.filter(row => row.status === 'pending' && (this.personRow(row.personId).account_id ?? this.personRow(row.personId).steward_id) === actor.id).map(row => row.bundleId ?? row.id));
    return { access, grants: this.grants(actor), proposals, updates: this.consent.updates(actor), pendingCount: bundles.size + proposals.filter(row => row.canDecide || row.canResolve).length };
  }
  professional(actor: AccountRow, personId: string, value: unknown): Person {
    const person = this.personRow(personId); this.editable(actor, person);
    if (!actor.subscriber) fail(403, 'Subscriber entitlement is required to edit professional records.');
    const body = object(value); keys(body, ['skills', 'available']);
    if (!Array.isArray(body.skills) || body.skills.length > 20) fail(400, 'Provide up to 20 skills.');
    const skills = [...new Set(body.skills.map(skill => text(skill, 'Skill', 80, true)))];
    const available = boolean(body.available, 'Availability');
    this.run('INSERT INTO professions(person_id,skills,available) VALUES(?,?,?) ON CONFLICT(person_id) DO UPDATE SET skills=excluded.skills,available=excluded.available', personId, JSON.stringify(skills), +available);
    return this.person(actor, personId);
  }
  private business(actor: AccountRow, row: BusinessRow): Business {
    const manager = this.actor(row.manager_id);
    return { id: row.id, managerId: row.manager_id, managerLabel: this.account(actor, manager).label, name: row.name, category: row.category, description: row.description, location: row.location, available: !!row.available, canEdit: !!actor.admin || actor.id === row.manager_id };
  }
  businesses(actor: AccountRow, query = '', available = false): Business[] {
    const search = query.toLocaleLowerCase().trim();
    return this.all<BusinessRow>('SELECT * FROM businesses ORDER BY name,id').filter(row => !this.project(actor, this.personRow(this.actor(row.manager_id).person_id)).identityHidden).map(row => this.business(actor, row)).filter(row => (!available || row.available) && (!search || [row.name, row.category, row.location, row.description, row.managerLabel].some(value => value.toLocaleLowerCase().includes(search))));
  }
  private businessInput(value: unknown, previous?: BusinessRow): BusinessInput {
    const body = object(value); keys(body, businessFields);
    const merged = { name: previous?.name ?? '', category: previous?.category ?? '', description: previous?.description ?? '', location: previous?.location ?? '', available: !!previous?.available, ...body };
    return { name: text(merged.name, 'Business name', 160, true), category: text(merged.category, 'Category', 80, true), description: text(merged.description, 'Description', 10000), location: text(merged.location, 'Location'), available: boolean(merged.available, 'Availability') };
  }
  createBusiness(actor: AccountRow, value: unknown): Business {
    if (!actor.subscriber) fail(403, 'Subscriber entitlement is required to create businesses.');
    const input = this.businessInput(value); const businessId = id('business');
    this.run('INSERT INTO businesses(id,manager_id,name,category,description,location,available) VALUES(?,?,?,?,?,?,?)', businessId, actor.id, input.name, input.category, input.description, input.location, +input.available);
    return this.business(actor, this.one<BusinessRow>('SELECT * FROM businesses WHERE id=?', businessId)!);
  }
  updateBusiness(actor: AccountRow, businessId: string, value: unknown): Business {
    const previous = this.one<BusinessRow>('SELECT * FROM businesses WHERE id=?', businessId);
    if (!previous) fail(404, 'Business not found.');
    if (previous.manager_id !== actor.id && !actor.admin) fail(403, 'Only the managing account may edit this business.');
    if (!actor.subscriber) fail(403, 'Subscriber entitlement is required to edit businesses.');
    const input = this.businessInput(value, previous);
    this.run('UPDATE businesses SET name=?,category=?,description=?,location=?,available=? WHERE id=?', input.name, input.category, input.description, input.location, +input.available, businessId);
    return this.business(actor, this.one<BusinessRow>('SELECT * FROM businesses WHERE id=?', businessId)!);
  }
  insights(actor: AccountRow): Insights {
    const people = this.people(actor); const visible = people.filter(person => !person.identityHidden);
    function counts(values: string[]) { const map = new Map<string, number>(); values.forEach(value => map.set(value || 'Not recorded', (map.get(value || 'Not recorded') ?? 0) + 1)); return [...map].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)); }
    return { visiblePeople: visible.length, hiddenPeople: people.length - visible.length, residences: counts(visible.map(person => person.residence ?? '')), homeAreas: counts(visible.map(person => person.homeArea ?? '')), skills: counts(visible.flatMap(person => person.skills ?? [])), businesses: counts(this.businesses(actor).map(business => business.category)) };
  }
  visualisations(actor: AccountRow): VisualisationSnapshot {
    const people = this.all<PersonRow>(`${peopleQuery} ORDER BY p.id`).map(row => this.identity(actor, row));
    const relationships = this.familyLinks();
    const visiblePeople = new Set(people.filter(person => !person.identityHidden).map(person => person.id));
    const businesses = this.all<VisualBusiness>(`
      SELECT b.id, b.name, b.category, a.person_id AS managerPersonId
      FROM businesses b JOIN accounts a ON a.id=b.manager_id ORDER BY b.id
    `).filter(business => visiblePeople.has(business.managerPersonId));
    const visibleBusinesses = new Set(businesses.map(business => business.id));
    const associations = this.consent.associations(actor)
      .filter(link => link.status === 'active' && visiblePeople.has(link.personId) && visibleBusinesses.has(link.businessId))
      .map(({ personId, businessId }) => ({ personId, businessId }));
    const projection = { people, relationships, businesses, associations };
    const projectionId = createHash('sha256').update(JSON.stringify(projection)).digest('hex');
    return { projectionId, ...projection };
  }
  reset(actor: AccountRow, value: unknown, invalidateContext?: () => void): Bootstrap {
    if (this.publicDemo ? actor.id !== PUBLIC_ACTOR_ID : !actor.admin) fail(403, 'This account cannot reset this registry.');
    const body = object(value); keys(body, ['confirmation']);
    if (body.confirmation !== 'RESET') fail(400, 'Confirm reset by supplying RESET.');
    resetDatabase(this.db, this.publicDemo, invalidateContext); return this.bootstrap(this.actor(actor.id));
  }
}
