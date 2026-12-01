import type { Page } from '@playwright/test';
import type { FamilyConnection } from '../../src/shared/contracts';
import type { VisualisationSnapshot } from '../../src/shared/visualisation-contracts';
import { expect, test } from './visitor-fixtures';

const action = { name: 'Show relationship in Family Explorer', exact: true } as const;
const people = { name: 'People & families', exact: true } as const;

async function profilePath(page: Page, id: string, open: () => Promise<void>) {
  const response = page.waitForResponse(res => res.url().endsWith('/people/' + id + '/connection') && res.ok());
  await open();
  const { path }: FamilyConnection = await (await response).json();
  const panel = page.getByRole('region', { name: 'How you’re related' });
  await expect(panel.getByRole('listitem')).toHaveText(path.map(step => (step.via || '') + step.displayName));
  return path;
}

async function expectRoute(page: Page, path: FamilyConnection['path']) {
  const diagram = page.getByRole('region', { name: 'Family explorer diagram' });
  await expect(diagram.getByRole('heading', { name: 'Family of Henry Otim' })).toBeVisible();
  const cards = diagram.locator('.kin-record.on-trail');
  await expect(cards).toHaveCount(path.length);
  const traced = diagram.locator('.kin-wires path.traced');
  await expect(traced).toHaveCount(path.length - 1);
  for (const [i, step] of path.entries()) {
    const card = cards.and(diagram.locator(`[data-route-step="${i}"]`));
    await expect(card.locator('strong')).toHaveText(step.displayName);
    if (i === 0) continue;
    const connector = diagram.locator(`.kin-wires g[data-route-step="${i}"]:has(path.traced)`);
    await expect(connector).toHaveAttribute('data-from', path[i - 1].id);
    await expect(connector).toHaveAttribute('data-to', step.id);
    const type = step.via === 'Parent' || step.via === 'Child' ? 'parent-child' : step.via!.toLowerCase().replace(' ', '-');
    await expect(connector).toHaveAttribute('data-link', type);
    await expect(connector.locator('path.traced')).toHaveCSS('stroke-width', '4px');
    await expect(card.locator('.kin-person span')).toHaveText(step.via!);
  }
  const selected = diagram.locator('.kin-record.active .kin-person');
  await expect(selected.locator('strong')).toHaveText(path.at(-1)!.displayName);
  await expect(selected).toHaveAttribute('aria-pressed', 'true');
  await expect(selected).toBeFocused();
  await expect(selected).toBeInViewport({ ratio: 0.95 });
  await expect(page.getByLabel('Selected person').getByRole('heading').first()).toHaveText(path.at(-1)!.displayName);
  return diagram;
}

test('keyboard opens the recorded route through a previously filtered Extended family view', async ({ page }, info) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip for now' }).press('Enter');
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('extended-family');
  await expect(page.locator('.overview-stats')).toContainText('5,000');
  const visualisations = page.getByRole('button', { name: 'Visualisations', exact: true });
  await expect(visualisations).toBeEnabled();
  await visualisations.press('Enter');
  await page.getByRole('button', { name: 'More views' }).press('Enter');
  await page.getByRole('button', { name: 'Family explorer', exact: true }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Family of Henry Otim' })).toBeVisible();
  await expect(page.locator('.kin-record[data-branch$="/p021"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Filters', exact: true }).press('Enter');
  await page.getByLabel('Search people in visualisations').fill('Henry Otim');
  const searchFilter = page.getByRole('button', { name: 'Clear search filter', exact: true });
  await expect(searchFilter).toHaveText('Henry Otim ×');
  await page.getByRole('button', people).press('Enter');
  await page.getByRole('searchbox', { name: 'Search people', exact: true }).fill('Alex Oceng');
  const path = await profilePath(page, 'p021', () => page.getByRole('button', { name: /Alex Oceng.*p021/ }).press('Enter'));
  expect(path).toHaveLength(8);
  await page.getByRole('button', action).press('Enter');
  const diagram = await expectRoute(page, path);
  await expect(searchFilter).toHaveCount(0);
  await diagram.screenshot({ path: info.outputPath('extended-arrival.png'), animations: 'disabled' });
  await diagram.getByRole('button', { name: 'Fit tree' }).press('Enter');
  await expect(diagram.locator('path.traced')).toHaveCount(7);
  await diagram.screenshot({ path: info.outputPath('extended-fit.png'), animations: 'disabled' });

  // Use the permitted ID in the finder, since anonymous people cannot be searched by name in People & families.
  const find = page.getByRole('searchbox', { name: 'Find a person' });
  const inspector = page.getByLabel('Selected person');
  async function openProfile(id: string) {
    await find.fill(id);
    await page.getByRole('button', { name: new RegExp('^Inspect .* ' + id + '$') }).press('Enter');
    await inspector.getByRole('button', { name: 'Open profile', exact: true }).press('Enter');
  }
  const anonymous = await profilePath(page, 'p4900', () => openProfile('p4900'));
  expect(anonymous.at(-1)).toMatchObject({ displayName: 'Private minor', identityHidden: true });
  await page.getByRole('button', action).press('Enter');
  await expectRoute(page, anonymous);
  const repeat = diagram.locator('.kin-record.reference[data-reference-to$="/p021/p025"]');
  await expect(repeat).toHaveCount(1);
  await expect(repeat).not.toHaveClass(/on-trail/);
  const original = await repeat.getAttribute('data-reference-to');
  await expect(diagram.locator(`.kin-record.on-trail[data-branch="${original}"]`)).toHaveCount(1);
  await diagram.getByRole('combobox', { name: 'Family arrangement' }).selectOption('radial');
  await expect(diagram.locator('path.traced')).toHaveCount(anonymous.length - 1);
  await expect(diagram.locator('.kin-record.active strong')).toHaveText('Private minor');
  await diagram.screenshot({ path: info.outputPath('anonymous-radial.png'), animations: 'disabled' });
  const disconnected = await profilePath(page, 'p017', () => openProfile('p017'));
  expect(disconnected).toEqual([]);
  await expect(page.getByText('No visible family path connects this person to Henry Otim.')).toBeVisible();
  await expect(page.getByRole('button', action)).toHaveCount(0);
});

test.describe('phone profile shortcut', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('touch opens David’s recorded Parent connector in Scenario', async ({ page }, info) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Skip for now' }).tap();
    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await menu.tap();
    await page.getByRole('button', { name: 'My profile', exact: true }).tap();
    await expect(page.getByRole('list', { name: 'Recorded path from Henry Otim' }).getByRole('listitem')).toHaveText(['Henry Otim']);
    await expect(page.getByRole('button', action)).toHaveCount(0);
    await menu.tap();
    await page.getByRole('button', people).tap();
    await page.getByRole('searchbox', { name: 'Search people', exact: true }).fill('David Ogena');
    const path = await profilePath(page, 'p012', () => page.getByRole('button', { name: /David Ogena.*p012/ }).tap());
    expect(path.map(step => step.via)).toEqual([null, 'Parent']);
    await page.getByRole('button', action).tap();
    const diagram = await expectRoute(page, path);
    await expect(diagram.locator('.kin-record[data-route-step="0"]')).toBeInViewport({ ratio: 0.8 });
    await page.screenshot({ path: info.outputPath('scenario-phone-arrival.png'), animations: 'disabled' });
  });
});

test('a step missing from the current snapshot cannot be traced', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await page.getByRole('button', people).click();
  await profilePath(page, 'p012', () => page.getByRole('button', { name: /David Ogena.*p012/ }).click());
  await page.route('**/api/visualisations', async route => {
    const response = await route.fetch();
    const snapshot: VisualisationSnapshot = await response.json();
    const relationships = snapshot.relationships.filter(link => link.fromId !== 'p012' || link.toId !== 'p001');
    await route.fulfill({ response, json: { ...snapshot, relationships } });
  });
  await page.getByRole('button', action).click();
  await expect(page.getByText('This recorded route is no longer available.', { exact: false })).toBeVisible();
  await expect(page.locator('[data-route-step]')).toHaveCount(0);
  await expect(page.getByLabel('Selected person')).toHaveCount(0);
});
