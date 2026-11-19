import { writeFile } from 'node:fs/promises';
import type { VisualisationSnapshot } from '../../src/shared/visualisation-contracts';
import { expect, test, type Page } from './fixtures';

async function openView(page: Page, name: string) {
  await page.getByRole('button', { name: 'More views' }).click();
  await page.getByRole('button', { name, exact: true }).click();
}

async function findPerson(page: Page, id: string) {
  const controls = page.getByRole('navigation', { name: 'Visualisation controls' });
  await controls.getByRole('searchbox', { name: 'Find a person' }).fill(id);
  await controls.getByRole('button', { name: new RegExp('^Inspect .* ' + id + '$') }).click();
  await expect(page.getByLabel('Selected person')).toContainText(id);
}

test('explore nine generations and one giant family at Population scale', async ({ page, request }, testInfo) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1366, height: 768 });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const times: Record<string, number> = {};
  const capture = process.env.ACHOLIWEB_EXTENDED_CAPTURE === '1';
  await page.goto('/');
  const switchStarted = performance.now();
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('extended-family');
  await expect.poll(async () => (await (await request.get('/api/registries')).json()).activeId).toBe('extended-family');
  await expect(page.getByRole('button', { name: 'Visualisations', exact: true })).toBeEnabled();
  times.createRegistry = Math.round(performance.now() - switchStarted);
  const response = await request.get('/api/visualisations', { headers: { 'x-actor-id': 'a-review' } });
  expect(response.ok()).toBe(true);
  const snapshot: VisualisationSnapshot = await response.json();
  const children = new Map<string, string[]>();
  for (const edge of snapshot.relationships) {
    if (edge.type !== 'parent') continue;
    if (!children.has(edge.fromId)) children.set(edge.fromId, []);
    children.get(edge.fromId)!.push(edge.toId);
  }
  function deepest(id: string): string[] {
    const branches = (children.get(id) ?? []).map(deepest);
    const longest = branches.reduce((a, b) => b.length > a.length ? b : a, []);
    return [id, ...longest];
  }
  const path = deepest('p021');
  expect(path).toHaveLength(9);

  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await openView(page, 'Community network');
  const canvas = page.getByLabel('Layered community network');
  const networkStarted = performance.now();
  await expect(canvas).toHaveAttribute('data-person-count', '5000');
  times.drawNetwork = Math.round(performance.now() - networkStarted);
  await page.screenshot({ path: testInfo.outputPath('network-overview.png') });

  if (capture) await page.screencast.start({
    path: testInfo.outputPath('network-travel.webm'), fps: 24, size: { width: 1366, height: 768 },
  });
  try {
    if (capture) await page.waitForTimeout(500);
    const selectStarted = performance.now();
    await findPerson(page, path[0]);
    await expect(canvas).not.toHaveAttribute('data-zoom', '1.000');
    await expect(canvas).toHaveAttribute('data-camera-settled', 'true');
    times.findAncestor = Math.round(performance.now() - selectStarted);
    await page.screenshot({ path: testInfo.outputPath('network-ancestor.png') });
    if (capture) await page.waitForTimeout(800);
    const followStarted = performance.now();
    const next = snapshot.people.find(person => person.id === path[1])!;
    await page.getByRole('button', { name: 'Follow ' + next.displayName + ' · Parent / child', exact: true }).click();
    await expect(page.getByLabel('Selected person')).toContainText(path[1]);
    await expect(canvas).toHaveAttribute('data-camera-settled', 'true');
    times.followConnection = Math.round(performance.now() - followStarted);
    if (capture) await page.waitForTimeout(800);
    await page.getByRole('button', { name: 'Return to overview' }).click();
    await expect(canvas).toHaveAttribute('data-person-count', '5000');
    if (capture) await page.waitForTimeout(850);
  } finally {
    if (capture) await page.screencast.stop();
  }
  await page.setViewportSize({ width: 2556, height: 1276 });
  await expect(canvas).toHaveAttribute('data-zoom', '1.000');
  await page.screenshot({ path: testInfo.outputPath('wide-overview-inspector.png') });
  await page.setViewportSize({ width: 1366, height: 768 });

  await openView(page, 'Family explorer');
  const active = page.locator('.kin-record.active');
  const centre = page.getByRole('button', { name: 'Centre on this person' });
  async function centreOn(id: string) {
    if (await centre.isEnabled()) await centre.click();
    await expect(active).toHaveAttribute('data-branch', id);
  }
  async function walk(route: string[], captureDescendants: boolean) {
    for (let index = 1; index < route.length; index++) {
      const key = route.slice(0, index + 1).join('/');
      const card = page.locator('.kin-record[data-branch="' + key + '"]');
      if (!(await card.count())) await active.getByRole('button', { name: /^More relatives/ }).click();
      await card.getByRole('button', { name: /^Inspect relative/ }).click();
      await expect(active).toHaveAttribute('data-branch', key);
      if (captureDescendants && (index === 3 || index === 8)) {
        await page.screenshot({ path: testInfo.outputPath('family-generation-' + (index + 1) + '.png') });
      }
    }
  }
  await findPerson(page, path[0]);
  await centreOn(path[0]);
  const treeStarted = performance.now();
  await walk(path, true);
  times.visitEightDescendants = Math.round(performance.now() - treeStarted);
  await expect(page.locator('.kin-command p')).toContainText('Child' + ' → child'.repeat(7));
  await expect(page.getByLabel('Selected person')).toContainText(path.at(-1)!);
  await centreOn(path.at(-1)!);
  const ancestorsStarted = performance.now();
  await walk([...path].reverse(), false);
  times.visitEightAncestors = Math.round(performance.now() - ancestorsStarted);
  await expect(page.locator('.kin-command p')).toContainText('Parent' + ' → parent'.repeat(7));

  const [wideParent, wideChildren] = [...children].find(([, relatives]) => relatives.length === 12)!;
  await findPerson(page, wideParent);
  await centreOn(wideParent);
  const lastChild = page.locator('.kin-record[data-branch="' + wideParent + '/' + wideChildren.at(-1) + '"]');
  await expect(lastChild).toHaveCount(0);
  await active.getByRole('button', { name: /^More relatives/ }).click();
  await lastChild.getByRole('button', { name: /^Inspect relative/ }).click();
  await expect(page.getByLabel('Selected person')).toContainText(wideChildren.at(-1)!);
  await page.screenshot({ path: testInfo.outputPath('family-wide-branch.png') });
  expect(errors).toEqual([]);
  await writeFile(testInfo.outputPath('trial.json'), JSON.stringify({
    people: snapshot.people.length, links: snapshot.relationships.length,
    anonymous: snapshot.people.filter(person => person.identityHidden).length, path, wideParent, times,
  }, null, 2));
});
