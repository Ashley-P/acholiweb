import { test, expect } from './fixtures';
import type { VisualisationSnapshot } from '../../src/shared/visualisation-contracts';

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

test('daylight atlas retains the world frame while inspecting the two Gulu boundaries', async ({page,request},info)=>{
  const headers = {'x-actor-id':'a-admin'};
  for (const [id,residence] of [['p001','Gulu City, Uganda'],['p002','Gulu District, Uganda']]) {
    expect((await request.patch('/api/people/' + id, {headers,data:{residence}})).ok()).toBeTruthy();
  }
  await page.setViewportSize({width:1366,height:768});
  await page.goto('/');
  await page.getByLabel('Demo identity').selectOption('a-admin');
  await page.getByRole('button',{name:'Visualisations',exact:true}).click();
  await page.getByRole('button',{name:'More views',exact:true}).click();
  await page.getByRole('button',{name:'World map',exact:true}).click();
  await page.getByRole('button',{name:'Northern Uganda',exact:true}).click();
  for (const [id,place] of [['p001','Gulu City'],['p002','Gulu District']]){
    await page.getByLabel('Inspect reference place').selectOption(place+', Uganda');
    await expect(page.locator('.geo-district.chosen')).toHaveAttribute('aria-label',place+' boundary');
    await expect(page.getByLabel('Selected group')).toContainText(id);
    await expect(page.locator('.geo-world .geo-frame')).toBeVisible();
    await expect(page.locator('.geo-regional-mark text').filter({hasText:/^Gulu City$/})).toBeVisible();
    await expect(page.locator('.geo-regional-mark text').filter({hasText:/^Gulu District$/})).toBeVisible();
    expect(await page.locator('.geo-settlement').count()).toBeGreaterThan(0);
  }
  await page.screenshot({path:info.outputPath('daylight-gulu-laptop.png')});
  await page.getByRole('button',{name:'Filters',exact:true}).click();
  await page.getByLabel('Search people in visualisations').fill('no-person-with-this-record');
  await page.keyboard.press('Escape');
  const district = page.getByRole('button',{name:'Gulu District boundary',exact:true});
  await district.focus();
  await page.keyboard.press('Space');
  await expect(page.getByLabel('Selected group')).toContainText('0 eligible people');
  await expect(district).toHaveAttribute('aria-pressed','true');
  const city = page.getByRole('button',{name:'Gulu City boundary',exact:true});
  await city.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Selected group')).toContainText('Gulu City, Uganda');
});

test('Population atlas renders offline relief, lands regionally and inspects accurate residence and endpoint groups', async ({
  page,
  request,
}, testInfo) => {
  await request.post('/api/registries/select', {
    headers: { 'x-actor-id': 'a-review' },
    data: { id: 'population' },
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const remote: string[] = [];
  const relief: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (url.includes('/atlas/relief/')) relief.push(url);
    if (
      /^https?:/.test(url) &&
      new URL(url).origin !== new URL(page.url()).origin &&
      page.url() !== 'about:blank'
    )
      remote.push(url);
  });
  await page.goto('/');
  const loading = page.waitForResponse((r) => r.url().endsWith('/api/visualisations') && r.ok());
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'Diaspora globe', exact: true }).click();
  const permitted = (await (await loading).json()) as VisualisationSnapshot;
  const canvas = page.getByLabel('Rotatable 3D residence globe');
  await expect(page.locator('.atlas-map')).toHaveAttribute('data-atlas-ready', 'true', { timeout: 20000 });
  await expect(canvas).toBeVisible();
  await expect(
    page.getByText(permitted.people.filter((p) => p.residence).length.toLocaleString() + ' mapped', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator('.atlas-map')).toHaveAttribute('data-settled-subject', 'World overview', {
    timeout: 20000,
  });
  expect(relief.length).toBeGreaterThan(0);
  await page.screenshot({ path: testInfo.outputPath('population-globe.png') });
  await page.getByRole('button', { name: 'Northern Uganda', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Northern Uganda', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Atlas controls' }).click();
  const places = page.getByLabel('Inspect residence');
  for (const place of ['Gulu City, Uganda', 'Gulu District, Uganda']) {
    await places.selectOption(place);
    await expect(page.locator('.atlas-map')).toHaveAttribute('data-settled-subject', place, { timeout: 20000 });
    if (place === 'Gulu City, Uganda')
      await expect
        .poll(async () => Number(await page.locator('.atlas-map').getAttribute('data-rendered-settlements')))
        .toBeGreaterThan(1);
    await expect(page.locator('.vis-group')).toContainText(place);
    await expect(page.locator('.vis-group')).toContainText(
      permitted.people.filter((p) => p.residence === place).length + ' eligible people',
    );
  }
  await page.getByRole('button', { name: '← Back', exact: true }).click();
  await expect(page.locator('.vis-group')).toContainText('Gulu City, Uganda');
  await page.getByRole('button', { name: 'Europe', exact: true }).click();
  await expect(page.locator('.vis-group')).toContainText('Europe');
  await page.getByLabel('Globe endpoints').selectOption('birthplace');
  const pairs = page.getByLabel('Inspect endpoint pair');
  const key = await pairs.locator('option').nth(1).getAttribute('value');
  const [from, to] = key!.split('|');
  await pairs.selectOption(key!);
  await expect(page.locator('.vis-group')).toContainText(from + ' → ' + to);
  await expect(page.locator('.vis-group')).toContainText(
    permitted.people.filter((p) => p.birthplace === from && p.residence === to).length + ' eligible people',
  );
  await page.getByRole('button', { name: 'Reset view', exact: true }).click();
  await expect(page.getByText('World overview', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '← Back', exact: true })).toBeDisabled();
  expect(remote).toEqual([]);
});

test('changing the endpoint basis clears inspected unavailable endpoint members', async ({ page, request }) => {
  await request.patch('/api/people/p001', { headers: { 'x-actor-id': 'a-review' }, data: { homeArea: '' } });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'Atlas controls' }).click();
  await page.getByRole('button', { name: /Endpoint unavailable ·/ }).click();
  await expect(page.getByRole('heading', { name: 'Endpoint unavailable' })).toBeVisible();
  await page.getByLabel('Globe endpoints').selectOption('birthplace');
  await expect(page.getByRole('complementary', { name: 'Selected group' })).toHaveCount(0);
});

test('WebGL-disabled globe routes to its supported offline map', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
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
