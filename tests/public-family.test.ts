import { describe, expect, it } from 'vitest';
import { Registry } from '../src/server/registry';
import { describePath } from '../src/server/family-connection';
import { PUBLIC_ACTOR_ID } from '../src/server/public-baseline';
import { PUBLIC_BASELINE_VERSIONS } from '../src/shared/registry-contracts';

describe('Henry’s private synthetic starting data', () => {
  it.each(['scenario', 'population', 'extended-family'] as const)('supports independent requests, a family and subscriber work in %s', profile => {
    const registry = new Registry(':memory:', profile, true);
    try {
      const henry = registry.actor(PUBLIC_ACTOR_ID);
      expect(henry).toMatchObject({ person_id: 'p001', subscriber: 1, admin: 0 });
      expect(registry.person(henry, henry.person_id).displayName).toBe('Henry Otim');
      expect(registry.bootstrap(henry).baselineVersion).toBe(PUBLIC_BASELINE_VERSIONS[profile]);
      expect(registry.connectionToHenry(henry, 'p012')).toMatchObject({
        term: 'Parent', path: [{ displayName: 'Henry Otim', via: null }, { displayName: 'David Ogena', via: 'Parent' }],
      });
      expect(registry.connectionToHenry(henry, 'p010').term).toBe('Past spouse');
      expect(registry.connectionToHenry(henry, 'p001').term).toBe('You');
      expect(registry.connectionToHenry(henry, 'p017')).toEqual({ term: null, path: [] });
      const outgoing = registry.createRequestBundle(henry, { personId: 'p002', fields: ['email'], reason: 'Arrange a visit' })[0];
      expect(outgoing).toMatchObject({ canDecide: false, status: 'pending' });
      expect(() => registry.decideRequest(henry, outgoing.id, { status: 'approved' })).toThrow(/another account/);
      expect(registry.decideRequest(henry, 'req-public-contact', { status: 'approved' })).toMatchObject({
        personId: 'p001', requesterId: 'a-requester', canDecide: true, status: 'approved',
      });
      expect(registry.updateBusiness(henry, 'b001', { description: 'Open on Saturday' }).description).toBe('Open on Saturday');
      expect(() => registry.updateBusiness(henry, 'b003', { description: 'Changed' })).toThrow(/managing account/);
      expect(registry.professional(henry, henry.person_id, { skills: ['Bookkeeping'], available: true }).skills).toEqual(['Bookkeeping']);
    } finally { registry.close(); }
  });

  it('traces the large family through recorded ancestors and exposes only permitted names', () => {
    const registry = new Registry(':memory:', 'extended-family', true);
    try {
      const henry = registry.actor(PUBLIC_ACTOR_ID);
      const founder = registry.connectionToHenry(henry, 'p021');
      expect(founder.term).toBe('5× great-grandparent');
      expect(founder.path.map(step => step.id)).toEqual(['p001', 'p013', 'p563', 'p275', 'p073', 'p056', 'p030', 'p021']);
      const protectedPath = registry.connectionToHenry(henry, 'p4900');
      expect(protectedPath.term).toBe('Sixth cousin once removed');
      expect(protectedPath.path.at(-1)).toEqual({ id: 'p4900', displayName: 'Private minor', identityHidden: true, via: 'Child' });
      const actualName = registry.person(registry.actor('a-admin'), 'p4900').displayName;
      expect(JSON.stringify(protectedPath)).not.toContain(actualName);
    } finally { registry.close(); }
  });

  it('leaves the original extended family and internal decision queue available for review', () => {
    const original = new Registry(':memory:', 'extended-family');
    try {
      const henry = original.actor(PUBLIC_ACTOR_ID);
      expect(original.connectionToHenry(henry, 'p021').term).toBeNull();
      expect(original.inbox(henry).pendingCount).toBe(0);
      expect(original.bootstrap(henry).baselineVersion).toBe('1.0.0');
    } finally { original.close(); }
  });

  it('identifies siblings through a parent, preserving the distinction from co-parents', () => {
    expect(describePath(['Parent', 'Child'])).toBe('Sibling');
    expect(describePath(['Child', 'Parent'])).toBe('Co-parent');
    expect(describePath(['Parent', 'Parent', 'Child'])).toBe('Aunt or uncle');
    expect(describePath(['Parent', 'Parent', 'Child', 'Child'])).toBe('First cousin');
    expect(describePath(['Current spouse', 'Parent', 'Child'])).toBe('Spouse’s sibling');
    expect(describePath(['Parent', 'Child', 'Past spouse'])).toBe('Sibling’s past spouse');
  });
});
