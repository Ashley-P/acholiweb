import type { DatabaseSync } from 'node:sqlite';
import { BASELINE_VERSION, REGISTRY_BASELINE_VERSIONS } from '../shared/contracts.js';
import { populationNamePicker, populationResidence } from './population-seed.js';
import { extendedFamilySeed } from './extended-family-seed.js';
import { BUSINESS_CATEGORIES as categories } from '../shared/catalogue.js';
import type { RegistryId } from '../shared/registry-contracts.js';

// This is a fictional fixture distribution, not a population or naming model.
// Typed geographic labels keep cities/towns distinct from namesake districts.
export const PLACES = [
  'Agago District, Uganda', 'Amuru District, Uganda', 'Gulu District, Uganda',
  'Kitgum District, Uganda', 'Lamwo District, Uganda', 'Nwoya District, Uganda',
  'Omoro District, Uganda', 'Pader District, Uganda', 'Gulu City, Uganda',
  'Kitgum Municipality, Uganda', 'Kampala City, Uganda', 'London, United Kingdom',
  'Manchester, United Kingdom',
];

const components = [
  'Oceng', 'Aceng', 'Owor', 'Awor', 'Otyeno', 'Atyeno', 'Onyango', 'Anyango',
  'Mwaka', 'Lamwaka', 'Otim', 'Atim', 'Oyoo', 'Ayoo', 'Olum', 'Alum', 'Odero',
  'Adero', 'Owino', 'Lawino', 'Okot', 'Akot', 'Ojok', 'Ajok', 'Ouma', 'Auma',
  'Opiyo', 'Apiyo', 'Ocen', 'Acen', 'Okello', 'Akello', 'Odong', 'Adong',
  'Omara', 'Lamaro', 'Ogena', 'Ageno', 'Okwera', 'Akwero',
];
const givenNames = ['Alex', 'Grace', 'Henry', 'Ruth', 'Daniel', 'Esther', 'Sam', 'Rose', 'Peter', 'Joy', 'David', 'Anna'];
const internationalNames = ['Morgan Ellis', 'Jordan Taylor', 'Camille Martin', 'Robin Fischer'];
const skills = ['Produce trading', 'Tailoring', 'Mechanical repairs', 'Building work', 'Catering', 'Teaching', 'Nursing', 'Bookkeeping', 'Digital support', 'Farm supplies', 'Logistics', 'Language tutoring'];

interface SeedPerson {
  id: string;
  name: string;
  year: number | null;
  child: boolean;
  residence: string;
  home: string;
  birthplace: string;
  steward: string | null;
}

interface SeedAccount {
  id: string;
  personId: string;
  label: string;
  admin: boolean;
  subscriber: boolean;
  scenario: string | null;
}

const personId = (n: number) => `p${String(n).padStart(3, '0')}`;
const accountId = (n: number) => `a${String(n).padStart(3, '0')}`;

function peopleAndAccounts(groupCount: number, profile?: RegistryId): { people: SeedPerson[]; accounts: SeedAccount[] } {
  const fixtureNames = [
    'Henry Otim', 'Grace Atim', 'Alex Okello', 'Ruth Akello', 'Sam Ocen',
    'Joy Acen', 'Daniel Owor', 'Esther Lawino', 'Rose Auma', 'Peter Ojok',
    'Anna Lamaro', 'David Ogena', 'Ruth Ageno', 'Henry Omara', 'Esther Alum',
    'Alex Otyeno', 'Relative with incomplete details', 'Morgan Ellis', 'Sam Mwaka', 'Grace Ayoo',
  ];
  const fixtureYears = [1979, 1977, 1985, 1992, 2012, null, 1950, 1989, 1981, 1978, 1987, 1952, 1955, 1931, 1934, 2000, null, 1982, 1975, 1998];
  const people: SeedPerson[] = fixtureNames.map((name, index) => ({
    id: personId(index + 1), name, year: fixtureYears[index] ?? null,
    child: index === 4 || index === 5,
    residence: PLACES[index % PLACES.length],
    home: index === 16 ? '' : PLACES[(index * 3) % 8],
    birthplace: index === 16 ? '' : PLACES[(index * 5) % 10],
    steward: [4, 5, 6, 16, 18, 19].includes(index) ? 'a-steward' : [8, 9, 10, 15].includes(index) ? 'a-review' : 'a-admin',
  }));
  people[17].birthplace = 'Manchester, United Kingdom';
  people[17].residence = 'London, United Kingdom';
  people[17].home = 'Manchester, United Kingdom';

  const accounts: SeedAccount[] = [
    { id: 'a-review', personId: 'p001', label: 'Henry Otim · multiple spouses', admin: false, subscriber: true, scenario: 'Multiple current/past spouses and an adult child' },
    { id: 'a-steward', personId: 'p002', label: 'Grace Atim · record steward', admin: false, subscriber: true, scenario: 'Stewards minors, an uncertain-age child and adult relatives' },
    { id: 'a-admin', personId: 'p003', label: 'Alex Okello · demo administrator', admin: true, subscriber: true, scenario: 'Correct records, reassign stewardship and reset the demo' },
    { id: 'a-basic', personId: 'p004', label: 'Ruth Akello · non-subscriber', admin: false, subscriber: false, scenario: 'Browse and retain saved business/professional records without editing them' },
    { id: 'a-requester', personId: 'p008', label: 'Esther Lawino · access requester', admin: false, subscriber: true, scenario: 'Request restricted fields from a separate approver' },
  ];

  const nextName = profile === 'population' ? populationNamePicker(components, fixtureNames) : undefined;
  const ugandaPlaces = PLACES.slice(0, 11);
  // Complete ten-person groups complement the 20 hand-written scenario fixtures.
  // Names are chosen independently of explicit relationship links.
  for (let group = 0; group < groupCount; group++) {
    const first = 21 + group * 10;
    const steward = accountId(first + 2);
    const years: (number | null)[] = [
      1940 + group % 8, 1943 + group % 8, 1969 + group % 8,
      1971 + group % 8, 1996 + group % 6, 1999 + group % 6,
      group % 4 === 0 ? null : 2012 + group % 10,
      1973 + group % 8, 1991 + group % 7, group % 6 === 0 ? null : 1980 + group % 18,
    ];
    for (let offset = 0; offset < 10; offset++) {
      const n = first + offset;
      const name = nextName ? nextName() : offset === 8 && group % 6 === 0
        ? internationalNames[(group / 6) % internationalNames.length]
        : `${givenNames[(n * 7 + group) % givenNames.length]} ${components[(n * 11 + group * 3) % components.length]}`;
      const home = group % 7 === 0 && offset === 9 ? '' : PLACES[(group + offset % 3) % 8];
      const residence = profile === 'population' ? populationResidence(n - 21, ugandaPlaces) : offset === 8 && group % 6 === 0
        ? PLACES[11 + group % 2]
        : PLACES[(group * 7 + offset * 3) % PLACES.length];
      people.push({
        id: personId(n), name, year: years[offset], child: offset === 6,
        home, residence,
        birthplace: group % 5 === 0 && offset === 9 ? '' : offset === 8 && group % 6 === 0 ? PLACES[12] : PLACES[(group + offset * 2) % 10],
        steward,
      });
    }
    for (const offset of [2, 4]) {
      const person = people[first + offset - 1];
      accounts.push({
        id: accountId(first + offset), personId: person.id, label: person.name,
        admin: false, subscriber: group % 3 !== 0, scenario: null,
      });
    }
  }
  const accountPeople = new Set(accounts.map(account => account.personId));
  for (const person of people) if (accountPeople.has(person.id)) person.steward = null;
  return { people, accounts };
}

/** Populate an empty migrated database. The caller owns the transaction. */
export function seedDatabase(db: DatabaseSync, profile?: RegistryId): void {
  const extended = profile === 'extended-family' ? extendedFamilySeed() : undefined;
  const groupCount = profile === 'population' ? 498 : profile === undefined ? 48 : 0;
  const { people, accounts } = peopleAndAccounts(groupCount, profile);
  if (extended) {
    const nextName = populationNamePicker(components, people.map(p => p.name));
    for (const { number, year, child } of extended.people) {
      const id = personId(number);
      const name = nextName();
      const hasAccount = year !== null && year >= 1950 && !child && number % 7 === 0;
      people.push({
        id, name, year, child, steward: hasAccount ? null : 'a-admin',
        residence: year === null ? '' : populationResidence(number - 21, PLACES.slice(0, 11)),
        home: number % 9 === 0 ? '' : PLACES[number % 8],
        birthplace: year === null || number % 7 === 0 ? '' : PLACES[number % 10],
      });
      if (hasAccount) accounts.push({
        id: accountId(number), personId: id, label: name,
        admin: false, subscriber: number % 3 !== 0, scenario: null,
      });
    }
  }
  const insertPerson = db.prepare('INSERT INTO people (id,display_name,birth_year,is_child,residence,home_area,birthplace,email,phone,steward_id) VALUES (?,?,?,?,?,?,?,?,?,?)');
  for (const person of people) {
    const number = Number(person.id.slice(1));
    insertPerson.run(person.id, person.name, person.year, Number(person.child), person.residence, person.home, person.birthplace,
      number % 9 === 0 ? '' : `${person.id}@people.example.test`,
      number % 7 === 0 ? '' : `DEMO-${String(number).padStart(4, '0')}`, person.steward);
  }
  const insertAccount = db.prepare('INSERT INTO accounts (id,person_id,label,admin,subscriber,scenario) VALUES (?,?,?,?,?,?)');
  for (const account of accounts) insertAccount.run(account.id, account.personId, account.label, Number(account.admin), Number(account.subscriber), account.scenario);

  const insertRelationship = db.prepare('INSERT INTO relationships (id,type,from_id,to_id,status,start_date,end_date) VALUES (?,?,?,?,?,?,?)');
  let linkNumber = 0;
  const parent = (from: number, to: number) => insertRelationship.run(`r${String(++linkNumber).padStart(4, '0')}`, 'parent', personId(from), personId(to), 'current', null, null);
  const spouse = (from: number, to: number, status = 'current', start: string | null = null, end: string | null = null) => insertRelationship.run(`r${String(++linkNumber).padStart(4, '0')}`, 'spouse', personId(Math.min(from, to)), personId(Math.max(from, to)), status, start, end);
  spouse(1, 9, 'current', '2008-06-12');
  spouse(1, 11, 'current');
  spouse(1, 10, 'past', '1998-04-10', '2006-09-20');
  spouse(8, 18, 'current', '2015-08-15');
  parent(12, 1); parent(13, 1); parent(14, 12); parent(15, 12);
  parent(1, 16); parent(10, 16);
  parent(7, 2); parent(7, 19); parent(2, 5); parent(2, 6); parent(19, 20);
  for (let group = 0; group < groupCount; group++) {
    const p = 21 + group * 10;
    spouse(p, p + 1, group % 5 === 0 ? 'past' : 'current');
    parent(p, p + 2); parent(p + 1, p + 2);
    parent(p, p + 7); parent(p + 1, p + 7);
    if (group % 3 !== 0) spouse(p + 2, p + 3);
    parent(p + 2, p + 4); parent(p + 3, p + 4);
    parent(p + 2, p + 5);
    if (group % 4 !== 0) parent(p + 3, p + 5);
    parent(p + 2, p + 6);
    spouse(p + 4, p + 8, group % 7 === 0 ? 'past' : 'current');
    // offset 9 remains unlinked to exercise incomplete and isolated records.
  }
  for (const family of extended?.families ?? []) {
    const { coParent, children } = family;
    if (family.spouses && coParent) spouse(family.parent.number, coParent.number);
    for (const child of children) {
      parent(family.parent.number, child.number);
      if (coParent) parent(coParent.number, child.number);
    }
  }

  const insertProfession = db.prepare('INSERT INTO professions (person_id,skills,available) VALUES (?,?,?)');
  for (const person of people) {
    const n = Number(person.id.slice(1));
    if (person.child || n % 5 === 0 || n === 17 ||
      (extended && n > 20 && (person.year === null || person.year < 1950))) continue;
    const selected = [skills[n % skills.length]];
    if (n % 3 !== 0) selected.push(skills[(n + 5) % skills.length]);
    if (n % 11 === 0) selected.push(skills[(n + 9) % skills.length]);
    insertProfession.run(person.id, JSON.stringify(selected), Number(n % 3 !== 0));
  }

  const insertBusiness = db.prepare('INSERT INTO businesses (id,manager_id,name,category,description,location,available) VALUES (?,?,?,?,?,?,?)');
  let businessNumber = 0;
  const businessManagers = profile ? accounts.length : 60;
  for (let index = 0; index < businessManagers; index++) {
    const manager = accounts[index];
    const count = index < 8 ? 2 : 1;
    for (let offset = 0; offset < count; offset++) {
      const n = ++businessNumber;
      const category = categories[(index + offset * 3) % categories.length];
      insertBusiness.run(`b${String(n).padStart(3, '0')}`, manager.id,
        `Demo ${category} Collective ${String(n).padStart(2, '0')}`, category,
        `Invented ${category.toLowerCase()} service for the synthetic AcholiWeb demonstration.`,
        PLACES[(index * 3 + offset) % PLACES.length], Number(n % 3 !== 0));
    }
  }

  const insertRequest = db.prepare('INSERT INTO requests (id,person_id,requester_id,field,reason,status) VALUES (?,?,?,?,?,?)');
  insertRequest.run('req-seed-pending', 'p005', 'a-requester', 'identity', 'Synthetic review: demonstrate an approval decision.', 'pending');
  insertRequest.run('req-seed-approved', 'p002', 'a-requester', 'email', 'Synthetic review: demonstrate revocation of an existing grant.', 'approved');
  insertRequest.run('req-seed-denied', 'p007', 'a-basic', 'phone', 'Synthetic review: demonstrate a denied request.', 'denied');
  db.exec("UPDATE requests SET bundle_id=id; INSERT INTO grants SELECT id,person_id,requester_id,field,'request' FROM requests WHERE status='approved';");
  if (profile) seedConsentScenarios(db);

  const insertMeta = db.prepare('INSERT INTO meta (key,value) VALUES (?,?)');
  insertMeta.run('baseline_version', profile ? REGISTRY_BASELINE_VERSIONS[profile] : BASELINE_VERSION);
  insertMeta.run('synthetic', 'true');
  insertMeta.run('baseline_reference_year', '2026');
  if (profile) insertMeta.run('registry_profile', profile);
}

/** Curated claims are isolated from Henry's initial decision queue. */
function seedConsentScenarios(db: DatabaseSync): void {
  const insertLink = db.prepare("INSERT INTO relationships(id,type,from_id,to_id,status,start_date,end_date) VALUES(?,'parent',?,?,'current',NULL,NULL)");
  const declinedLink = 'r-demo-correction-declined';
  const escalatedLink = 'r-demo-correction-escalated';
  insertLink.run(declinedLink, 'p007', 'p004');
  insertLink.run(escalatedLink, 'p008', 'p005');
  const linkSnapshot = (id: string, from: string, to: string) => ({ id, type: 'parent', from_id: from, to_id: to, status: 'current', start_date: null, end_date: null });
  const insertProposal = db.prepare('INSERT INTO proposals(id,type,action,status,proposer_id,proposer_person_id,person_id,other_person_id,business_id,relationship_id,association_id,payload,reason,explanation) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  function proposal(row: {
    id: string; type: 'family' | 'business'; action: 'add' | 'remove' | 'associate' | 'role';
    status: 'pending' | 'declined' | 'escalated'; proposer: string; proposerPerson: string;
    person: string; other?: string; business?: string; relationship?: string;
    association?: string; payload: unknown; reason: string; explanation?: string;
  }) {
    insertProposal.run(row.id, row.type, row.action, row.status, row.proposer,
      row.proposerPerson, row.person, row.other ?? null, row.business ?? null,
      row.relationship ?? null, row.association ?? null, JSON.stringify(row.payload),
      row.reason, row.explanation ?? '');
  }
  proposal({ id: 'proposal-demo-family-add', type: 'family', action: 'add', status: 'pending',
    proposer: 'a-steward', proposerPerson: 'p007', person: 'p007', other: 'p018',
    payload: { relationship: { type: 'parent', fromId: 'p007', toId: 'p018', status: 'current', startDate: null, endDate: null } },
    reason: 'Synthetic scenario: inspect and decide a proposed parent connection.' });
  proposal({ id: 'proposal-demo-correction-declined', type: 'family', action: 'remove', status: 'declined',
    proposer: 'a-steward', proposerPerson: 'p007', person: 'p007', other: 'p004', relationship: declinedLink,
    payload: { snapshot: linkSnapshot(declinedLink, 'p007', 'p004') },
    reason: 'Synthetic scenario: ask for correction of an incorrectly recorded parent connection.',
    explanation: 'Declined: This scenario preserves the existing connection until agreement or administrator resolution.' });
  proposal({ id: 'proposal-demo-correction-escalated', type: 'family', action: 'remove', status: 'escalated',
    proposer: 'a-requester', proposerPerson: 'p008', person: 'p008', other: 'p005', relationship: escalatedLink,
    payload: { snapshot: linkSnapshot(escalatedLink, 'p008', 'p005') },
    reason: 'Synthetic scenario: inspect a correction already referred to the administrator.',
    explanation: 'Declined: The steward disputes this correction.\nEscalated: Please review both sides before deciding.' });
  proposal({ id: 'proposal-demo-business-pending', type: 'business', action: 'associate', status: 'pending',
    proposer: 'a-steward', proposerPerson: 'p002', person: 'p008', business: 'b003',
    payload: { role: 'Language tutor' }, reason: 'Synthetic scenario: confirm or decline a proposed business association.' });
  db.prepare("INSERT INTO associations(id,person_id,business_id,role,visibility,status) VALUES('association-demo-hidden','p008','b004','Bookkeeper','hidden','active')").run();
  proposal({ id: 'proposal-demo-role-pending', type: 'business', action: 'role', status: 'pending',
    proposer: 'a-requester', proposerPerson: 'p008', person: 'p008', business: 'b004', association: 'association-demo-hidden',
    payload: { role: 'Coordinator' }, reason: 'Synthetic scenario: the agreed Bookkeeper role stays until this change is accepted.' });
  db.prepare("INSERT INTO grants(id,person_id,recipient_id,field,source) VALUES('grant-demo-proactive','p020','a-requester','email','proactive')").run();
  db.prepare("INSERT INTO request_updates(id,recipient_id,person_id,other_person_id,business_id,message) VALUES('update-demo-sharing','a-requester','p020',NULL,NULL,'Information was shared proactively')").run();
}
