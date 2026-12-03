import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { AccountRow } from './registry';
import type { Business, Person } from '../shared/contracts';
import { JOB_TYPES, PAY_PERIODS, WORK_DISTRICTS, type Advert, type AdvertInput, type Professional, type WorkCounts, type WorkProfile } from '../shared/work-contracts';
import { boolean, date, fail, keys, object, text } from './validation';

interface ProfileRow { person_id: string; role: string; skills: string; available: number; looking_for_work: number; preferred_districts: string; fictional_cv: number }
interface AdvertRow {
  id: string; author_id: string; business_id: string | null; title: string; employer: string; district: string;
  job_type: string; closing_date: string; schedule: string; description: string; responsibilities: string;
  qualifications: string; how_to_apply: string; pay: number | null; pay_period: string; status: 'open' | 'closed';
}
const choice = (value: unknown, options: readonly string[], label: string) => {
  if (typeof value !== 'string' || !options.includes(value)) fail(400, `Choose a valid ${label}.`);
  return value;
};

/** Uses the owning Registry's captured database and identity/business projections. */
export class WorkRegistry {
  constructor(private db: DatabaseSync, private context: {
    people: (actor: AccountRow) => Person[];
    businesses: (actor: AccountRow) => Business[];
  }) {}

  private profile(row?: ProfileRow): WorkProfile {
    return { role: row?.role ?? '', skills: JSON.parse(row?.skills ?? '[]'), available: !!row?.available,
      lookingForWork: !!row?.looking_for_work, preferredDistricts: JSON.parse(row?.preferred_districts ?? '[]'), fictionalCv: !!row?.fictional_cv };
  }
  ownProfile(actor: AccountRow): WorkProfile {
    return this.profile(this.db.prepare('SELECT * FROM professions WHERE person_id=?').get(actor.person_id) as ProfileRow | undefined);
  }
  saveProfile(actor: AccountRow, value: unknown): WorkProfile {
    const body = object(value);
    keys(body, ['role', 'skills', 'available', 'lookingForWork', 'preferredDistricts', 'fictionalCv']);
    const role = text(body.role, 'Role', 120);
    if (!Array.isArray(body.skills) || body.skills.length > 20) fail(400, 'Provide up to 20 skills.');
    const skills = [...new Set(body.skills.map(skill => text(skill, 'Skill', 80, true)))];
    const available = boolean(body.available, 'Availability');
    const lookingForWork = boolean(body.lookingForWork, 'Looking for work');
    const fictionalCv = boolean(body.fictionalCv, 'Fictional CV');
    if (!Array.isArray(body.preferredDistricts) || body.preferredDistricts.length > WORK_DISTRICTS.length) fail(400, 'Choose preferred work districts.');
    const preferredDistricts = [...new Set(body.preferredDistricts.map(district => choice(district, WORK_DISTRICTS, 'district')))];
    const previous = this.ownProfile(actor);
    if (!actor.subscriber && (role !== previous.role || JSON.stringify(skills) !== JSON.stringify(previous.skills) || available !== previous.available)) {
      fail(403, 'Subscriber entitlement is required to edit your role, skills or professional availability.');
    }
    this.db.prepare(`INSERT INTO professions(person_id,skills,available,role,looking_for_work,preferred_districts,fictional_cv)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(person_id) DO UPDATE SET skills=excluded.skills,available=excluded.available,
      role=excluded.role,looking_for_work=excluded.looking_for_work,preferred_districts=excluded.preferred_districts,fictional_cv=excluded.fictional_cv`)
      .run(actor.person_id, JSON.stringify(skills), +available, role, +lookingForWork, JSON.stringify(preferredDistricts), +fictionalCv);
    return this.ownProfile(actor);
  }
  professionals(actor: AccountRow, query = '', available = false, looking = false, district = ''): Professional[] {
    if (district) choice(district, WORK_DISTRICTS, 'district');
    const visible = new Map(this.context.people(actor).filter(person => !person.identityHidden).map(person => [person.id, person]));
    const search = query.trim().toLocaleLowerCase();
    return (this.db.prepare('SELECT * FROM professions').all() as unknown as ProfileRow[]).flatMap(row => {
      const person = visible.get(row.person_id);
      const profile = this.profile(row);
      if (!person || (!profile.role && !profile.skills.length && !profile.lookingForWork)) return [];
      if (available && !profile.available || looking && !profile.lookingForWork) return [];
      if (district && (!profile.lookingForWork || !profile.preferredDistricts.includes(district))) return [];
      if (search && ![person.displayName, profile.role, ...profile.skills].some(value => value.toLocaleLowerCase().includes(search))) return [];
      return [{ id: person.id, displayName: person.displayName, role: profile.role, skills: profile.skills,
        available: profile.available, lookingForWork: profile.lookingForWork,
        preferredDistricts: profile.lookingForWork ? profile.preferredDistricts : [] }];
    }).sort((a, b) => a.displayName.localeCompare(b.displayName) || a.id.localeCompare(b.id));
  }
  private projectAdvert(actor: AccountRow, row: AdvertRow): Advert {
    return { id: row.id, title: row.title, employer: row.employer, businessId: row.business_id,
      district: row.district, jobType: row.job_type, closingDate: row.closing_date, schedule: row.schedule,
      description: row.description, responsibilities: row.responsibilities, qualifications: row.qualifications,
      howToApply: row.status === 'open' ? row.how_to_apply : '', pay: row.pay, payPeriod: row.pay_period,
      status: row.status, canClose: row.status === 'open' && row.author_id === actor.id };
  }
  adverts(actor: AccountRow): Advert[] {
    const businesses = new Set(this.context.businesses(actor).map(business => business.id));
    return (this.db.prepare("SELECT * FROM adverts WHERE status='open' ORDER BY title,id").all() as unknown as AdvertRow[])
      .filter(row => !row.business_id || businesses.has(row.business_id)).map(row => this.projectAdvert(actor, row));
  }
  advert(actor: AccountRow, id: string): Advert {
    const row = this.db.prepare('SELECT * FROM adverts WHERE id=?').get(id) as AdvertRow | undefined;
    if (!row || row.business_id && !this.context.businesses(actor).some(business => business.id === row.business_id)) fail(404, 'Advert not found.');
    return this.projectAdvert(actor, row);
  }
  createAdvert(actor: AccountRow, value: unknown): Advert {
    const body = object(value);
    keys(body, ['title', 'employer', 'businessId', 'district', 'jobType', 'closingDate', 'schedule', 'description', 'responsibilities', 'qualifications', 'howToApply', 'pay', 'payPeriod']);
    const businessId = body.businessId === null ? null : text(body.businessId, 'Business', 100, true);
    const business = businessId ? this.context.businesses(actor).find(row => row.id === businessId) : undefined;
    if (businessId && !business) fail(400, 'Choose a listed business.');
    // Linking identifies the employer; it never grants management rights to that business.
    const employer = business?.name ?? text(body.employer, 'Employer', 160, true);
    const closingDate = date(body.closingDate, 'Closing date');
    if (!closingDate) fail(400, 'Provide a closing date.');
    const pay = body.pay;
    if (pay !== null && (typeof pay !== 'number' || !Number.isFinite(pay) || pay < 0 || pay > 1e12)) fail(400, 'Pay must be a non-negative UGX amount or null.');
    const input: AdvertInput = {
      title: text(body.title, 'Job title', 160, true), employer, businessId,
      district: choice(body.district, WORK_DISTRICTS, 'district'), jobType: choice(body.jobType, JOB_TYPES, 'job type'), closingDate,
      schedule: text(body.schedule, 'Schedule', 300), description: text(body.description, 'Role description', 5000, true),
      responsibilities: text(body.responsibilities, 'Responsibilities', 3000, true), qualifications: text(body.qualifications, 'Required qualifications', 3000, true),
      howToApply: text(body.howToApply, 'Fictional application instructions', 2000, true),
      pay: pay as number | null, payPeriod: pay === null ? '' : choice(body.payPeriod, PAY_PERIODS, 'pay period'),
    };
    const id = `advert-${randomUUID()}`;
    this.db.prepare(`INSERT INTO adverts(id,author_id,business_id,title,employer,district,job_type,closing_date,schedule,description,responsibilities,qualifications,how_to_apply,pay,pay_period)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, actor.id, input.businessId, input.title, input.employer, input.district, input.jobType, input.closingDate, input.schedule, input.description, input.responsibilities, input.qualifications, input.howToApply, input.pay, input.payPeriod);
    return this.advert(actor, id);
  }
  closeAdvert(actor: AccountRow, id: string): Advert {
    const row = this.db.prepare('SELECT author_id FROM adverts WHERE id=?').get(id) as { author_id: string } | undefined;
    if (!row) fail(404, 'Advert not found.');
    if (row.author_id !== actor.id) fail(403, 'Only the posting demo identity can close this advert.');
    this.db.prepare("UPDATE adverts SET status='closed' WHERE id=?").run(id);
    return this.advert(actor, id);
  }
  counts(actor: AccountRow): WorkCounts {
    const adverts = this.adverts(actor);
    const seekers = this.professionals(actor, '', false, true);
    return { region: { adverts: adverts.length, seekers: seekers.length }, districts: WORK_DISTRICTS.map(district => ({
      district, adverts: adverts.filter(advert => advert.district === district).length,
      seekers: seekers.filter(person => person.preferredDistricts.includes(district)).length,
    })) };
  }
}
