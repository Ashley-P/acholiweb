import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test.beforeEach(async ({ request }) => {
  const reset = await request.post('/api/reset', { headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' } });
  expect(reset.ok()).toBeTruthy();
});

test('business-sector exploration opens the matching business directory', async ({ page }) => {
  await page.goto('/');
  const sector = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Business sectors', exact: true }) });
  const firstRow = sector.getByRole('button').first();
  await expect(firstRow).toBeVisible();
  await firstRow.click();
  await expect(page.getByRole('button', { name: 'Businesses', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.business-card').first()).toBeVisible();
});

test('suggested business sectors join the existing breakdown instead of splitting equivalent categories', async ({ page, request }) => {
  const headers = { 'x-actor-id': 'a-review' };
  const insights = await (await request.get('/api/insights', { headers })).json();
  const before = insights.businesses.find((row: { label: string; count: number }) => row.label === 'Health and social services').count;
  await page.goto('/');
  await page.getByRole('button', { name: 'Skills & businesses', exact: true }).click();
  await page.getByRole('button', { name: /Add business/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Add a business' });
  const suggestion = await dialog.locator('datalist option[value^="Health"]').getAttribute('value');
  await dialog.getByLabel('Business name').fill('Suggested-sector review fixture');
  await dialog.getByLabel('Category').fill(suggestion!);
  await dialog.getByRole('button', { name: 'Add business', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('button', { name: `Explore Health and social services, ${before + 1}`, exact: true })).toBeVisible();
});

test('geography drilldowns match their visible counts including unrecorded places', async ({ page, request }) => {
  const person = await request.post('/api/people', { headers: { 'x-actor-id': 'a-review' }, data: { displayName: 'Unrecorded residence fixture', birthYear: 1990 } });
  expect(person.ok()).toBeTruthy();
  await page.goto('/');
  const residence = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Current residence', exact: true }) });
  const row = residence.getByRole('button').first();
  const label = (await row.getAttribute('aria-label'))!;
  const count = Number(label.match(/, (\d+)$/)![1]);
  await row.click();
  await expect(page.locator('.results-heading b')).toHaveText(String(count));
  await expect(page.getByRole('button', { name: 'Clear place filter' })).toBeVisible();
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  const missing = residence.getByRole('button', { name: /^Explore Not recorded,/ });
  const missingCount = Number((await missing.getAttribute('aria-label'))!.match(/, (\d+)$/)![1]);
  await missing.click();
  await expect(page.locator('.results-heading b')).toHaveText(String(missingCount));
  await expect(page.locator('.person-card').first()).toContainText('Residence not recorded');
});

test('representative desktop and mobile layouts render without overflow and preserve dialog focus', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  mkdirSync('.scratch/captures', { recursive: true });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Current residence', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Explore .*?, \d+$/ }).first()).toBeVisible();
  await page.screenshot({ path: '.scratch/captures/overview-desktop.png', fullPage: true });
  const addPerson = page.getByRole('button', { name: 'Add person', exact: true });
  await addPerson.click();
  const dialog = page.getByRole('dialog', { name: 'Add a person' });
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate(node => node.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(addPerson).toBeFocused();
  await page.getByRole('button', { name: /^Explore my family/ }).click();
  await expect(page.getByRole('heading', { name: 'Family explorer', exact: true })).toBeVisible();
  await page.screenshot({ path: '.scratch/captures/family-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Current residence', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: '.scratch/captures/overview-mobile.png', fullPage: true });
  await page.getByRole('button', { name: 'People & families', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'People & families', exact: true })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(errors).toEqual([]);
});
