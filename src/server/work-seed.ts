import type { DatabaseSync } from 'node:sqlite';
import { WORK_DISTRICTS } from '../shared/work-contracts.js';

/** Fictional opportunity examples, applied only to fresh or confirmed-reset visitor copies. */
export function seedWork(db: DatabaseSync) {
  const profile = db.prepare(`UPDATE professions SET role=?,looking_for_work=1,preferred_districts=? WHERE person_id=?`);
  profile.run('Community coordinator', JSON.stringify(['Gulu', 'Omoro']), 'p001');
  profile.run('Language tutor', JSON.stringify(['Gulu', 'Kitgum']), 'p002');
  profile.run('Bookkeeper', JSON.stringify(['Kitgum']), 'p008');
  const insert = db.prepare(`INSERT INTO adverts(id,author_id,business_id,title,employer,district,job_type,closing_date,schedule,description,responsibilities,qualifications,how_to_apply,pay,pay_period)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  WORK_DISTRICTS.forEach((district, index) => insert.run(`demo-advert-${index + 1}`, 'a-review', index === 0 ? 'b001' : null,
    `${district} community ${index % 2 ? 'coordinator' : 'assistant'}`, index === 0 ? 'Demo Trade Collective 01' : `${district} Demo Workshop`, district,
    index % 2 ? 'Part-time' : 'Contract', '2027-12-31', 'Weekdays, hours agreed with the fictional employer',
    'Help a fictional community team organise local activities and keep clear records. This vacancy is an illustrative demo example.',
    'Coordinate scheduled activities.\nKeep accurate records.\nCommunicate with the team.',
    'Clear communication and basic record-keeping skills.\nRelevant community experience is welcome.',
    'Demo only: describe your interest in a fictional covering note. No applications are sent or collected.',
    index % 3 === 0 ? null : 600000 + index * 50000, index % 3 === 0 ? '' : 'month'));
}
