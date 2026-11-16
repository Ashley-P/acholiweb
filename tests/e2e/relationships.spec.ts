import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test.beforeEach(async ({ request }) => {
  expect((await request.post('/api/reset', { headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' } })).ok()).toBeTruthy();
});

test('an unselected search shows its validation error on the first save click', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  await page.getByRole('button', { name: /Add relationship/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a family relationship' });
  await dialog.getByRole('combobox', { name: 'Find a relative', exact: true }).fill('Grace Atim');
  await expect(dialog.getByRole('option').filter({ hasText: 'p002' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Add relationship', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('Choose a matching person');
});

test('the relationship popup creates a full child record and link without leaving the profile', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  await page.getByRole('button', { name: /Add relationship/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a family relationship' });
  await expect(dialog.getByRole('combobox', { name: 'Find a relative', exact: true })).toBeVisible();
  await dialog.getByRole('combobox', { name: 'Relationship to Henry Otim', exact: true }).selectOption('child');
  await expect(dialog.getByLabel('Relationship status')).toHaveCount(0);
  await expect(dialog.getByLabel(/^Start date/)).toHaveCount(0);
  await expect(dialog.getByLabel(/^End date/)).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Add a new relative', exact: true }).click();
  await dialog.getByLabel('Display name').fill('Inline browser child');
  await dialog.getByLabel(/^Birth year/).fill('2018');
  await dialog.getByLabel('Current residence', { exact: true }).fill('Gulu City, Uganda');
  await dialog.getByLabel('Ancestral / home area').fill('Agago District, Uganda');
  await dialog.getByLabel('Birthplace', { exact: true }).fill('Kampala City, Uganda');
  await dialog.getByLabel(/^Email/).fill('inline@example.test');
  await dialog.getByLabel(/^Phone/).fill('DEMO-INLINE');
  mkdirSync('.scratch/captures', { recursive: true });
  await page.screenshot({ path: '.scratch/captures/relative-new-child.png', fullPage: true });
  await dialog.getByRole('button', { name: 'Create & link relative', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.family-node').filter({ hasText: 'Inline browser child' })).toBeVisible();
});

test('the combined picker distinguishes repeated names, supports keyboard choice and clears stale selection', async ({ page, request }) => {
  const headers = { 'x-actor-id': 'a-review' };
  for (const birthYear of [2015, 2016]) {
    expect((await request.post('/api/people', { headers, data: { displayName: 'Repeated picker relative', birthYear } })).ok()).toBeTruthy();
  }
  const writes: unknown[] = [];
  page.on('request', request => { if (request.url().endsWith('/api/relationship-proposals') && request.method() === 'POST') writes.push(request.postDataJSON().relationship); });
  await page.goto('/');
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  await page.getByRole('button', { name: /Add relationship/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a family relationship' });
  const picker = dialog.getByRole('combobox', { name: 'Find a relative', exact: true });
  await dialog.getByRole('combobox', { name: 'Relationship to Henry Otim' }).selectOption('child');
  await picker.fill('Repeated picker');
  const options = dialog.getByRole('option').filter({ hasText: 'Repeated picker relative' });
  await expect(options).toHaveCount(2);
  const firstId = (await options.first().locator('small').innerText()).split(' · ')[0];
  const createBox = await dialog.getByRole('button', { name: 'Add a new relative', exact: true }).boundingBox();
  const firstBox = await options.first().boundingBox();
  expect(createBox!.y).toBeLessThan(firstBox!.y);
  mkdirSync('.scratch/captures', { recursive: true });
  await page.screenshot({ path: '.scratch/captures/relative-picker-desktop.png', fullPage: true });
  await picker.press('ArrowDown'); await picker.press('Enter');
  await expect(dialog.getByText(/^Selected:/)).toContainText(firstId);
  await picker.fill('Repeated');
  await expect(dialog.getByText(/^Selected:/)).toHaveCount(0);
  await picker.press('Enter');
  await expect(dialog).toBeVisible();
  expect(writes).toEqual([]);
  await dialog.getByRole('button', { name: 'Add relationship', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('Choose a matching person');
  await picker.focus();
  await expect(options).toHaveCount(2);
  await picker.press('ArrowDown'); await picker.press('Enter');
  await dialog.getByRole('button', { name: 'Add relationship', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  expect(writes).toEqual([expect.objectContaining({ toId: firstId, fromId: 'p001' })]);
  expect((await (await request.get('/api/bootstrap', { headers })).json()).counts.people).toBe(502);
});

test('new-relative drafts survive mode changes and failed linking, and cancellation creates nothing', async ({ page, request }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  await page.getByRole('button', { name: /Add relationship/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a family relationship' });
  await dialog.getByRole('button', { name: 'Add a new relative', exact: true }).click();
  await dialog.getByLabel('Display name').fill('Retained parent draft');
  await dialog.getByLabel(/^Birth year/).fill('2020');
  await dialog.getByLabel(/^Email/).fill('retained@example.test');
  await dialog.getByRole('button', { name: 'Use an existing person', exact: true }).click();
  await dialog.getByRole('button', { name: 'Add a new relative', exact: true }).click();
  await expect(dialog.getByLabel('Display name')).toHaveValue('Retained parent draft');
  await expect(dialog.getByLabel(/^Email/)).toHaveValue('retained@example.test');
  await dialog.getByRole('button', { name: 'Create & link relative', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('A parent must be older');
  await expect(dialog.getByLabel('Display name')).toHaveValue('Retained parent draft');
  const headers = { 'x-actor-id': 'a-review' };
  expect((await (await request.get('/api/bootstrap', { headers })).json()).counts.people).toBe(500);
  page.once('dialog', confirmation => confirmation.accept());
  await dialog.getByRole('button', { name: 'Close dialog', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  expect((await (await request.get('/api/bootstrap', { headers })).json()).counts.people).toBe(500);
});

test('spouse fields are contextual and hidden date values never enter a child link', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  await page.getByRole('button', { name: /Add relationship/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a family relationship' });
  const kind = dialog.getByRole('combobox', { name: 'Relationship to Henry Otim' });
  await kind.selectOption('spouse');
  const status = dialog.getByLabel('Relationship status');
  await expect(dialog.getByLabel(/^End date/)).toHaveCount(0);
  await status.selectOption('past');
  await dialog.getByLabel(/^Start date/).fill('2010-01-01');
  await dialog.getByLabel(/^End date/).fill('2020-01-01');
  await status.selectOption('current');
  await expect(dialog.getByLabel(/^End date/)).toHaveCount(0);
  await kind.selectOption('child');
  await expect(status).toHaveCount(0);
  await expect(dialog.getByLabel(/^Start date/)).toHaveCount(0);
  await dialog.getByRole('combobox', { name: 'Find a relative', exact: true }).fill('Grace Atim');
  await expect(dialog.getByRole('option').filter({ hasText: 'p002' })).toBeVisible();
  mkdirSync('.scratch/captures', { recursive: true });
  await page.screenshot({ path: '.scratch/captures/relative-picker-mobile.png', fullPage: true });
  await dialog.getByRole('button', { name: 'Add a new relative', exact: true }).click();
  await dialog.getByLabel('Display name').fill('Contextual fields child');
  await dialog.getByLabel(/^Birth year/).fill('2018');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  mkdirSync('.scratch/captures', { recursive: true });
  await page.screenshot({ path: '.scratch/captures/relative-mobile.png', fullPage: true });
  const save = page.waitForRequest(request => request.url().endsWith('/people/p001/relatives') && request.method() === 'POST');
  await dialog.getByRole('button', { name: 'Create & link relative', exact: true }).click();
  expect((await save).postDataJSON()).toMatchObject({ kind: 'child', status: 'current', startDate: null, endDate: null });
  await expect(dialog).not.toBeVisible();
});
