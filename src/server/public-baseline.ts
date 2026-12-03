import type { DatabaseSync } from 'node:sqlite';
import { PUBLIC_BASELINE_VERSIONS, type RegistryId } from '../shared/registry-contracts.js';
import { seedWork } from './work-seed.js';

export const PUBLIC_ACTOR_ID = 'a-review';

/** Applied inside the seed transaction only for a new or reset private demo. */
export function applyPublicBaseline(db: DatabaseSync, profile: RegistryId) {
  seedWork(db);
  const request = db.prepare(`INSERT INTO requests(id, bundle_id, person_id, requester_id, field, reason, status)
    VALUES (?, ?, ?, ?, ?, ?, 'pending')`);
  request.run('req-public-contact', 'req-public-contact', 'p001', 'a-requester', 'email',
    'Henry, could I email you about booking your collective for our community market?');
  request.run('req-public-outgoing', 'req-public-outgoing', 'p002', PUBLIC_ACTOR_ID, 'phone',
    'Grace, could I call you to arrange a time to talk about the registry?');
  if (profile === 'extended-family') {
    // Generation six, born 1935, is a parent of Ruth Ageno (1955), Henry’s recorded parent.
    db.prepare(`INSERT INTO relationships(id, type, from_id, to_id, status)
      VALUES ('r-public-ruth-parent', 'parent', 'p563', 'p013', 'current')`).run();
  }
  db.prepare("UPDATE meta SET value = ? WHERE key = 'baseline_version'").run(PUBLIC_BASELINE_VERSIONS[profile]);
}
