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
