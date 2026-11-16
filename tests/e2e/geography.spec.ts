import { test, expect } from './fixtures';
import type { VisualisationSnapshot } from '../../src/shared/visualisation-contracts';

test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post('/api/reset', { headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' } })
    ).ok(),
  ).toBeTruthy();
});

test('world references distinguish custom text, visible members, districts and municipal seats on a narrow screen', async ({
  page,
  request,
}, testInfo) => {
  const actor = { 'x-actor-id': 'a-review' };
  expect(
    (await request.patch('/api/people/p001', { headers: actor, data: { residence: 'Gulu' } })).ok(),
  ).toBeTruthy();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByLabel('Demo identity').selectOption('a-review');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'World map', exact: true }).click();
  const snap = (await (
    await request.get('/api/visualisations', { headers: actor })
  ).json()) as VisualisationSnapshot;
  const uganda = snap.people.filter((p) => p.residence?.endsWith(', Uganda'));
  await expect(page.getByRole('button', { name: 'Unmapped · 1', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Unmapped · 1', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Unmapped residences' })).toBeVisible();
  await expect(page.locator('.vis-group')).toContainText('p001');
  await page.getByRole('button', { name: /^Map group Uganda,/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Uganda reference places' })).toBeVisible();
  await expect(page.locator('.vis-group')).toContainText(uganda.length + ' eligible people');
  const options = page.getByLabel('Inspect reference place');
  const visiblePlaces = [...new Set(uganda.map((p) => p.residence!))];
  for (const label of visiblePlaces) await expect(options.locator('option', { hasText: label })).toHaveCount(1);
  const first = visiblePlaces[0];
  await options.selectOption(first);
  await expect(page.locator('.vis-group')).toContainText(uganda.find((p) => p.residence === first)!.id);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.locator('.geo-scene').screenshot({ path: testInfo.outputPath('map-narrow.png') });
  await page.getByRole('button', { name: 'World extent' }).click();
  await expect(page.getByRole('heading', { name: 'Residences by country' })).toBeVisible();
});

test('Population globe renders locally, rotates, switches recorded endpoints and inspects a group', async ({
  page,
  request,
}, testInfo) => {
  await request.post('/api/registries/select', {
    headers: { 'x-actor-id': 'a-review' },
    data: { id: 'population' },
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'World map', exact: true }).click();
  await expect(page.getByRole('group', { name: 'World residence map' })).toBeVisible();
  await expect(page.getByLabel('Explore country').locator('option')).toHaveCount(44);
  await page.locator('.geo-scene').screenshot({ path: testInfo.outputPath('population-map.png') });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const start = Date.now();
  await page.getByRole('button', { name: 'Diaspora globe', exact: true }).click();
  const canvas = page.getByLabel('Rotatable 3D residence globe');
  await expect(canvas).toBeVisible();
  const rendering = await canvas.evaluate(async (node: HTMLCanvasElement) => {
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    const gl = node.getContext('webgl')!;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      width: node.width,
      height: node.height,
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      error: gl.getError(),
    };
  });
  expect(rendering.error).toBe(0);
  const elapsed = Date.now() - start;
  const before = await canvas.screenshot({ path: testInfo.outputPath('population-globe.png') });
  const turned = Date.now();
  await canvas.focus();
  await page.keyboard.press('ArrowRight');
  expect((await canvas.screenshot()).equals(before)).toBe(false);
  const rotated = Date.now() - turned;
  await page.getByLabel('Globe endpoints').selectOption('birthplace');
  const selector = page.getByLabel('Inspect endpoint pair');
  const pair = await selector.locator('option').nth(1).textContent();
  await selector.selectOption({ index: 1 });
  await expect(page.locator('.vis-group')).toContainText(pair!.split(' · ')[0]);
  const count = Number(pair!.split(' · ')[1].replace(/[^\d]/g, ''));
  await expect(page.locator('.vis-group')).toContainText(count + ' eligible people');
  console.log(
    'Geography Population measurements',
    JSON.stringify({ elapsedToTwoFramesMs: elapsed, keyboardTurnWithScreenshotMs: rotated, ...rendering }),
  );
});

test('WebGL-disabled globe routes to its supported offline map', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...args: unknown[]) {
      if (type.startsWith('webgl')) return null;
      return Reflect.apply(original, this, [type, ...args]);
    } as typeof original;
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'Diaspora globe', exact: true }).click();
  await expect(page.getByRole('heading', { name: '3D globe unavailable' })).toBeVisible();
  await page.getByRole('button', { name: 'Open World map' }).click();
  await expect(page.getByRole('group', { name: 'World residence map' })).toBeVisible();
});
