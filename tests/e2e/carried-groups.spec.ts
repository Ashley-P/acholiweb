import { test, expect, type Page } from './fixtures';
import type { VisualisationSnapshot } from '../../src/shared/visualisation-contracts';

test.beforeEach(async ({ request }) => {
  const reset = await request.post('/api/reset', {
    headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' },
  });
  expect(reset.ok()).toBeTruthy();
});

async function openView(page: Page, name: string) {
  if (name !== 'Diaspora globe' && name !== 'Community galaxy') {
    await page.getByRole('button', { name: 'More views' }).click();
  }
  await page.getByRole('button', { name, exact: true }).click();
  await expect(page.getByRole('heading', { name, exact: true, level: 1 })).toBeVisible();
}

async function openRibbon(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await openView(page, 'Connections flow');
  const pair = page.getByLabel('Inspect pair');
  const key = await pair.locator('option').nth(1).getAttribute('value');
  if (!key) throw new Error('Expected a recorded endpoint pair');
  await pair.selectOption(key);
  const group = page.getByLabel('Selected group');
  await expect(group).toBeVisible();
  return { group, key };
}

async function carry(page: Page, destination: string, mode: 'Highlight' | 'Show only') {
  const group = page.getByLabel('Selected group');
  await group.getByText('Explore these people in…', { exact: true }).focus();
  await page.keyboard.press('Enter');
  await group.getByLabel('Destination view').selectOption(destination);
  await group.getByRole('button', { name: mode + ' these people' }).press('Enter');
  await expect(page.getByRole('heading', { name: destination, exact: true, level: 1 })).toBeFocused();
}

test('ribbon contributors carry by identity through all views in both modes', async ({ page, request }) => {
  test.setTimeout(100_000);
  const snapshot: VisualisationSnapshot = await (await request.get('/api/visualisations', {
    headers: { 'x-actor-id': 'a-review' },
  })).json();
  const { key } = await openRibbon(page);
  const ids = snapshot.people.filter(p => JSON.stringify([p.homeArea, p.residence]) === key).map(p => p.id);
  expect(ids.length).toBeGreaterThan(0);
  expect(ids.length).toBeLessThan(snapshot.people.length);
  const context = page.getByRole('group', { name: 'Carried group' });
  const drawing = page.getByLabel('Layered community network');
  await carry(page, 'Community network', 'Highlight');
  await expect(context).toContainText('Highlighted · ' + ids.length);
  await expect(drawing).toHaveAttribute('data-person-count', String(snapshot.people.length));
  await expect(drawing).toHaveAttribute('data-highlighted-count', String(ids.length));
  await context.getByRole('button', { name: 'Inspect carried group' }).click();
  const inspected = page.getByLabel('Selected group').getByRole('button', { name: /^Inspect / });
  await expect(inspected).toHaveCount(ids.length);
  const inspectedIds = await inspected.evaluateAll(buttons =>
    buttons.map(button => button.getAttribute('aria-label')!.split(' ').at(-1)).sort());
  expect(inspectedIds).toEqual(ids.sort());
  await inspected.first().click();
  await page.getByRole('button', { name: 'Open profile', exact: true }).click();
  await page.getByRole('button', { name: /Back to Visualisations/ }).click();
  await expect(context).toContainText('Highlighted · ' + ids.length);

  for (const [view, ready] of [
    ['Comparisons', '.comparison-chart .carried-bar'],
    ['World map', '.geo-world .geo-carried-share'],
    ['Diaspora globe', '[data-atlas-ready=true]'],
    ['Family explorer', '.kin-person'],
    ['Constellations', '.constellation-star[fill="#75eeff"]'],
    ['Community galaxy', '.star-field canvas'],
    ['Relationship matrix', '.pair-matrix'],
    ['Connections flow', '.carried-ribbon'],
  ]) {
    await openView(page, view);
    await expect(page.locator(ready).first()).toBeVisible();
    await expect(context).toContainText('Highlighted · ' + ids.length);
    await expect(page.locator('.scene-heading')).toContainText(snapshot.people.length + ' eligible people');
  }

  await context.getByRole('button', { name: 'Inspect carried group' }).click();
  await carry(page, 'Relationship matrix', 'Show only');
  await expect(page.locator('.scene-heading')).toContainText(ids.length + ' eligible people');
  await expect(page.locator('.pair-matrix tbody th small')).toHaveText(ids.slice(0, 8));
  for (const view of ['Comparisons', 'World map', 'Diaspora globe', 'Family explorer', 'Community network',
    'Constellations', 'Community galaxy', 'Connections flow']) {
    await openView(page, view);
    await expect(context).toContainText('Showing only · ' + ids.length);
    await expect(page.locator('.scene-heading')).toContainText(ids.length + ' eligible people');
  }
  await expect(page.locator('.river-sheet footer')).toContainText(ids.length + ' people with both endpoints');
  await expect(page.locator('.river-sheet footer')).toContainText('0 unavailable');
  await context.getByRole('button', { name: 'Clear group' }).click();
  await expect(context).toHaveCount(0);
  await expect(page.locator('.scene-heading')).toContainText(snapshot.people.length + ' eligible people');
});

test('reduced motion, filters and fresh projections recover without stale carried records', async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let unavailable = new Set<string>();
  await page.route('**/api/visualisations', async route => {
    const response = await route.fetch();
    if (!unavailable.size) return route.fulfill({ response });
    const data: VisualisationSnapshot = await response.json();
    data.people = data.people.filter(p => !unavailable.has(p.id));
    data.projectionId += [...unavailable].join(',');
    await route.fulfill({ response, json: data });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await openView(page, 'Comparisons');
  await page.getByRole('button', { name: 'Recorded skills', exact: true }).click();
  await page.locator('.comparison-pair button:enabled').first().click();
  const group = page.getByLabel('Selected group');
  const members = await group.getByRole('button', { name: /^Inspect / }).evaluateAll(buttons =>
    buttons.map(button => button.getAttribute('aria-label')!.split(' ').at(-1)!));
  expect(members.length).toBeGreaterThan(1);
  await group.getByText('Explore these people in…', { exact: true }).press('Enter');
  await group.getByLabel('Destination view').press('Escape');
  await expect(group.getByText('Explore these people in…', { exact: true })).toBeFocused();
  await carry(page, 'Community network', 'Show only');
  const drawing = page.getByLabel('Layered community network');
  const status = page.getByRole('group', { name: 'Carried group' });
  await page.getByLabel('Find a person').fill(members[0]);
  await page.getByRole('button', { name: new RegExp('^Inspect .* ' + members[0] + '$') }).click();
  await expect(drawing).toHaveAttribute('data-camera-settled', 'true');
  await expect(drawing).not.toHaveAttribute('data-zoom', '1.000');
  await page.getByRole('button', { name: 'Return to overview' }).press('Enter');
  await expect(drawing).toHaveAttribute('data-zoom', '1.000');
  await expect(page.getByLabel('Selected person')).toBeVisible();
  await expect(status).toContainText('Showing only · ' + members.length);

  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Search people in visualisations').fill('no member matches');
  await expect(status).toContainText('No group members available');
  await page.getByRole('button', { name: 'Clear all' }).click();
  await expect(status).toContainText('Showing only · ' + members.length);

  unavailable.add(members[0]);
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(status).toContainText('Showing only · ' + (members.length - 1));
  await expect(status).toContainText('Carried group');
  await expect(status).toContainText('Some group members are no longer available');
  await status.getByRole('button', { name: 'Inspect carried group' }).click();
  await expect(page.getByLabel('Selected group')).not.toContainText(members[0]);

  unavailable = new Set(members);
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(status).toContainText('Showing only · 0');
  await expect(status).toContainText('No group members available');
  await page.getByLabel('Demo identity').selectOption('a-requester');
  await expect(status).toHaveCount(0);
  await expect(drawing).toBeVisible();

  await openView(page, 'Connections flow');
  await page.getByLabel('Inspect pair').selectOption({ index: 1 });
  await carry(page, 'Community network', 'Highlight');
  await expect(status).toBeVisible();
  unavailable.clear();
  const switched = await request.post('/api/registries/select', {
    headers: { 'x-actor-id': 'a-review' }, data: { id: 'population' },
  });
  expect(switched.ok()).toBeTruthy();
  await expect(status).toHaveCount(0);
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await openView(page, 'Community network');
  await expect(drawing).toHaveAttribute('data-person-count', '5000');
  await expect(status).toHaveCount(0);
});

test('a narrow keyboard carry revalidates after an edit in a second tab', async ({ page }) => {
  await openRibbon(page);
  await page.getByLabel('Inspect pair').selectOption({ index: 1 });
  const source = page.getByLabel('Selected group');
  await expect(source).toContainText('p001');
  await carry(page, 'Comparisons', 'Highlight');
  await page.setViewportSize({ width: 700, height: 850 });
  const status = page.getByRole('group', { name: 'Carried group' });
  const originalName = await status.getByRole('button', { name: 'Inspect carried group' }).getAttribute('title');
  expect(originalName).toContain('→');
  await status.getByRole('button', { name: 'Inspect carried group' }).click();
  const narrowGroup = page.locator('.vis-group');
  await narrowGroup.getByText('Explore these people in…').press('Enter');
  await narrowGroup.getByLabel('Destination view').selectOption('World map');
  await narrowGroup.getByRole('button', { name: 'Show only these people' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'World map', exact: true, level: 1 })).toBeFocused();
  await expect(status).toContainText('Showing only · 1');

  const editor = await page.context().newPage();
  try {
    await editor.goto('/');
    await editor.getByRole('button', { name: /^Explore my family/ }).click();
    await editor.getByRole('button', { name: 'Edit person', exact: true }).click();
    await editor.getByLabel('Display name').fill('Updated trial record');
    await editor.getByRole('button', { name: 'Save changes', exact: true }).click();
    await expect(editor.getByRole('heading', { name: 'Updated trial record' })).toBeVisible();
    await expect(status.getByRole('button', { name: 'Inspect carried group' })).toHaveAttribute('title', 'Carried group');
    await status.getByRole('button', { name: 'Inspect carried group' }).click();
    await expect(narrowGroup).toContainText('Updated trial record');
    await expect(narrowGroup).not.toContainText('Henry Otim');
  } finally { await editor.close(); }
});
