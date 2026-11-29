import type { VisualisationSnapshot } from '../../src/shared/visualisation-contracts';
import { networkLayout } from '../../src/client/visualisations/network-layout';
import { test, expect } from './fixtures';

test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post('/api/reset', {
        headers: { 'x-actor-id': 'a-admin' },
        data: { confirmation: 'RESET' },
      })
    ).ok(),
  ).toBeTruthy();
});

test('network layers identify actual recorded connections and their endpoints', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click({ timeout: 4000 });
  await page.getByRole('button', { name: 'More views' }).click();
  await page.getByRole('button', { name: 'Community network', exact: true }).click();
  const drawing = page.getByLabel('Layered community network');
  await expect(drawing).toHaveAttribute('data-person-count', '20');
  await page.getByRole('button', { name: /Connection layers/ }).click();
  await expect(page.getByLabel('Parent / child', { exact: true })).toBeChecked();
  await expect(page.getByLabel('Recorded skills', { exact: true })).not.toBeChecked();
  await page.getByLabel('Recorded skills', { exact: true }).check();
  await page.getByRole('button', { name: /Connection layers/ }).click();
  const connections = page.getByLabel('Inspect a connection');
  await connections.selectOption({ index: 1 });
  await expect(page.getByRole('region', { name: 'Recorded connection' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset view', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Recorded connection' })).toHaveCount(0);
  await page.getByLabel('Find a person').fill('p001');
  await page.getByRole('button', { name: 'Inspect Henry Otim p001' }).click();
  const inspector = page.getByLabel('Selected person');
  await expect(drawing).not.toHaveAttribute('data-zoom', '1.000');
  const relative = inspector.getByRole('button', { name: /^Follow .* · Parent \/ child$/ }).first();
  const relativeName = (await relative.getAttribute('aria-label'))!.split(' · ')[0].slice(7);
  await relative.click();
  await expect(inspector.getByRole('heading', { name: relativeName, exact: true })).toBeVisible();

  await page.getByLabel('Demo identity').selectOption('a-requester');
  await page.getByLabel('Find a person').fill('p008');
  await page.getByRole('button', { name: /^Inspect .* p008$/ }).click();
  await page.getByRole('button', { name: /Connection layers/ }).click();
  await page.getByLabel('Management', { exact: true }).check();
  await page.getByLabel('Confirmed associations', { exact: true }).check();
  const association = inspector.getByRole('button', { name: /^Follow .* · Confirmed associations$/ }).first();
  const businessName = (await association.getAttribute('aria-label'))!.split(' · ')[0].slice(7);
  await association.click();
  const members = page.getByLabel('Selected group');
  await expect(members.getByRole('heading', { name: businessName, exact: true })).toBeVisible();
  await expect(members).toContainText('p008');
  await expect(members.getByRole('button', { name: /^Inspect / })).toHaveCount(2);
});

for (const { registry, count, target } of [
  { registry: 'scenario', count: 20, target: 'p001' },
  { registry: 'population', count: 5000, target: 'p5000' },
]) {
  test(`${registry} reveals one network name on demand and keeps the overview readable`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    if (registry === 'population') {
      await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption(registry);
      await expect(page.locator('.overview-stats > div').filter({ hasText: 'People in the registry' })).toContainText('5,000');
    }
    const snapshotResponse = page.waitForResponse((response) =>
      response.url().endsWith('/api/visualisations') && response.ok());
    await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
    await page.getByRole('button', { name: 'More views' }).click();
    await page.getByRole('button', { name: 'Community network', exact: true }).click();

    const scene = page.getByRole('region', { name: 'Community network exploration' });
    const canvas = page.getByLabel('Layered community network');
    const label = scene.locator('.network-hover-name');
    const snapshot: VisualisationSnapshot = await (await snapshotResponse).json();
    const person = snapshot.people.find(({ id }) => id === target)!;
    expect(snapshot.people).toHaveLength(count);
    await expect(canvas).toHaveAttribute('data-person-count', String(count));
    await expect(canvas).toHaveAttribute('data-zoom', '1.000');
    await expect(canvas).toHaveAttribute('data-camera-settled', 'true');
    await expect(scene.getByText('Hover a person’s dot for their name')).toBeVisible();
    await expect(label).toHaveCount(0);
    await scene.screenshot({ path: testInfo.outputPath('overview.png') });

    // Project the known person's position through the default overview camera.
    const mark = networkLayout(snapshot, snapshot.people).nodes.get(person.id)!;
    const { x, y, width, height } = (await canvas.boundingBox())!;
    const top = Math.min(height * 0.4, 115);
    const bottom = Math.min(height * 0.24, width < 540 ? 80 : 58);
    const visibleHeight = height - top - bottom;
    const markX = x + width * (0.5 + mark.x * 0.445);
    const markY = y + top + visibleHeight * (0.5 + mark.y * 0.48);
    await page.mouse.move(markX, markY);
    await expect(label).toHaveText(person.displayName);
    await expect(label).toBeVisible();
    await expect(canvas).toHaveAttribute('data-zoom', '1.000');
    const inspector = page.getByLabel('Selected person');
    await expect(inspector).toHaveCount(0);
    await scene.screenshot({ path: testInfo.outputPath('revealed-name.png') });

    await label.locator('span').hover();
    await expect(label).toHaveText(person.displayName);
    await page.keyboard.press('Escape');
    await expect(label).toHaveCount(0);
    await page.mouse.move(1, 1);
    await page.mouse.move(markX, markY);
    await expect(label).toHaveText(person.displayName);
    await page.mouse.move(1, 1);
    await expect(label).toHaveCount(0);
    await page.mouse.move(markX, markY);
    await page.mouse.click(markX, markY);
    const heading = inspector.getByRole('heading', { name: person.displayName, exact: true });
    await expect(heading).toBeVisible();
    await expect(canvas).not.toHaveAttribute('data-zoom', '1.000');
    await inspector.getByRole('button', { name: 'Close person details' }).click();

    const finder = page.getByLabel('Find a person');
    await finder.focus();
    await page.keyboard.type(person.id);
    const match = page.getByRole('button', { name: `Inspect ${person.displayName} ${person.id}`, exact: true });
    await expect(match).toBeVisible();
    await match.focus();
    await page.keyboard.press('Enter');
    await expect(heading).toBeVisible();
    await expect(canvas).not.toHaveAttribute('data-zoom', '1.000');
    await expect(canvas).toHaveAttribute('data-camera-settled', 'true');
    await page.getByRole('button', { name: 'Return to overview' }).click();
    await expect(canvas).toHaveAttribute('data-zoom', '1.000');
    await expect(canvas).toHaveAttribute('data-camera-settled', 'true');
    await expect(canvas).toHaveAttribute('data-person-count', String(count));
    await expect(label).toHaveCount(0);
    await expect(heading).toBeVisible();
    await scene.screenshot({ path: testInfo.outputPath('returned-overview.png') });
  });
}

test('constellations intersect overlapping memberships while retaining one star per person', async ({
  page,
}, testInfo) => {
  await page.route('**/api/visualisations', async route => {
    const response = await route.fetch();
    const snapshot = await response.json();
    snapshot.people.at(-1).skills = null;
    snapshot.people.at(-2).skills = [];
    await route.fulfill({ response, json: snapshot });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'More views' }).click();
  await page.getByRole('button', { name: 'Constellations', exact: true }).click();
  const chart = page.getByLabel('Constellation of people and group anchors');
  await page.getByLabel('Arrange by').selectOption('Recorded skills');
  const add = page.getByLabel('Add a group');
  const legend = page.getByRole('list', { name: 'Constellations legend' });
  const clear = page.getByRole('button', { name: 'Clear groups', exact: true });
  await expect(legend).toContainText('Group membership');
  await expect(clear).toBeDisabled();
  await expect(add.locator('option[value="empty-skills"]')).toContainText('No skills recorded');
  await expect(add.locator('option[value="unavailable"]')).toContainText('Skills unavailable');
  await add.selectOption('value:Nursing');
  await add.selectOption('value:Tailoring');
  await expect(legend).toContainText('In every selected group');
  const only = page.getByLabel('Only shared members');
  await only.check();
  const henry = chart.locator('[data-person="p001"]');
  await expect(henry).toHaveCount(1);
  await page.getByRole('button', { name: /Inspect .*shared member/ }).click();
  await expect(page.getByLabel('Selected group')).toContainText('Henry Otim');
  await page.getByRole('button', { name: 'Inspect Henry Otim p001' }).click();
  const selection = page.getByLabel('Selected person');
  await expect(selection.getByRole('button', { name: /Tailoring/ })).toBeVisible();
  await expect(selection.getByRole('button', { name: /Nursing/ })).toBeVisible();
  const third = await add.locator('option').nth(1).getAttribute('value');
  await add.selectOption(third!);
  await expect(henry).toHaveCount(0);
  await expect(page.getByText('No people belong to every selected group.')).toBeVisible();
  await page.getByRole('button', { name: 'Show all stars' }).click();
  await expect(chart).toHaveAttribute('data-person-count', '20');
  await page
    .locator('.constellation-plane')
    .screenshot({ path: testInfo.outputPath('constellations-scenario.png') });
  await only.check();
  await clear.focus();
  await page.keyboard.press('Enter');
  await expect(only).not.toBeChecked();
  await expect(only).toBeDisabled();
  await expect(legend).not.toContainText('In every selected group');
  await expect(chart).toHaveAttribute('data-person-count', '20');
});

test('galaxy without WebGL gives a reachable network alternative', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      return type.includes('webgl') ? null : Reflect.apply(getContext, this, [type, ...args]);
    } as typeof getContext;
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'Community galaxy', exact: true }).click();
  await expect(page.getByRole('heading', { name: '3D rendering is unavailable' })).toBeVisible();
  await page.getByRole('button', { name: 'Open Community network' }).click();
  await expect(page.getByLabel('Inspect a connection')).toBeVisible();
});

test('galaxy focuses and follows visible relatives, remembers skill memberships and resumes orbit', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'Community galaxy', exact: true }).click();
  await page.getByLabel('Find a person').fill('p001');
  const match = page.getByRole('button', { name: 'Inspect Henry Otim p001' });
  await match.focus();
  await page.keyboard.press('Escape');
  await expect(match).toHaveCount(0);
  await expect(page.getByLabel('Find a person')).toBeFocused();
  await page.getByLabel('Find a person').click();
  await match.click();
  const selection = page.getByRole('complementary', { name: 'Selected person' });
  await expect(selection).toContainText('Henry Otim');
  const follow = selection.getByRole('button', { name: /^Follow / }).first();
  const label = (await follow.getAttribute('aria-label'))!.slice(7);
  await follow.click();
  await expect(selection.getByRole('heading', { name: label, exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(selection.getByRole('heading', { name: 'Henry Otim', exact: true })).toBeVisible();
  await expect(selection.getByRole('button', { name: 'Explore Tailoring' })).toBeVisible();
  await selection.getByRole('button', { name: 'Explore Nursing' }).click();
  await expect(selection.getByRole('heading', { name: 'Henry Otim', exact: true })).toBeVisible();
  await expect(page.getByLabel('Arrange by')).toHaveValue('Recorded skills');
  await expect(page.getByLabel('Highlight group')).toHaveValue('value:Nursing');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(selection).toContainText('Henry Otim');
  await page.getByRole('button', { name: 'Pause motion', exact: true }).click();
  const canvas = page.getByLabel('Community galaxy, 3D person points');
  const frame = () =>
    canvas.evaluate(async (element) => {
      await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
      return (element as HTMLCanvasElement).toDataURL();
    });
  const pausedFrame = await frame();
  expect((await frame()) === pausedFrame).toBe(true);
  await page.getByRole('button', { name: 'Resume motion', exact: true }).click();
  await expect.poll(async () => (await frame()) !== pausedFrame).toBe(true);
  await expect(selection).toContainText('Henry Otim');
});
