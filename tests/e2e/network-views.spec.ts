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
  await expect(page.getByLabel('Parent / child', { exact: true })).toBeChecked();
  await expect(page.getByLabel('Recorded skills', { exact: true })).not.toBeChecked();
  await page.getByLabel('Recorded skills', { exact: true }).check();
  const connections = page.getByLabel('Inspect a connection');
  await connections.selectOption({ index: 1 });
  await expect(page.getByRole('region', { name: 'Recorded connection' })).toBeVisible();
});

test('constellations keep one mark and every recorded skill for a person', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'More views' }).click();
  await page.getByRole('button', { name: 'Constellations', exact: true }).click();
  await page.getByLabel('Arrange by').selectOption('Recorded skills');
  await expect(page.locator('.net-night svg title').filter({ hasText: 'Henry Otim' })).toHaveCount(1);
  await page
    .locator('.net-night g')
    .filter({ has: page.locator('title').filter({ hasText: 'Henry Otim' }) })
    .click();
  await expect(page.getByRole('complementary', { name: 'Selected person' })).toContainText('Henry Otim');
  await expect(
    page.locator('.net-memberships').getByRole('button', { name: 'Tailoring', exact: true }),
  ).toBeVisible();
  await expect(
    page.locator('.net-memberships').getByRole('button', { name: 'Nursing', exact: true }),
  ).toBeVisible();
  await page.locator('.net-memberships').getByRole('button', { name: 'Nursing', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Nursing', exact: true })).toBeVisible();
  await page.locator('.net-module').screenshot({ path: testInfo.outputPath('constellations-scenario.png') });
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
