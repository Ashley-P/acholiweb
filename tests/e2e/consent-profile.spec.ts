import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test.beforeEach(async ({ request }) => {
  expect((await request.post('/api/reset', { headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' } })).ok()).toBeTruthy();
});

test('failed inline edits retain entries and navigation respects keeping or discarding them', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  await page.getByRole('button', { name: 'Edit person', exact: true }).click();
  const form = page.getByRole('region', { name: 'Edit person details' });
  await form.getByLabel(/^Birth year/).fill('2020');
  const saved = page.waitForResponse(response => response.url().endsWith('/api/people/p001') && response.request().method() === 'PATCH');
  await form.getByRole('button', { name: 'Save changes', exact: true }).click();
  expect((await saved).status()).toBe(400);
  await expect(form.getByRole('alert')).toBeVisible();
  await expect(form.getByLabel(/^Birth year/)).toHaveValue('2020');
  page.once('dialog', confirmation => confirmation.dismiss());
  await page.getByRole('button', { name: 'Requests', exact: true }).click();
  await expect(form).toBeVisible();
  await expect(form.getByLabel(/^Birth year/)).toHaveValue('2020');
  mkdirSync('.scratch/captures/consent', { recursive: true });
  await page.screenshot({ path: '.scratch/captures/consent/desktop-profile.png', fullPage: true });
  page.once('dialog', confirmation => confirmation.accept());
  await page.getByRole('button', { name: 'Requests', exact: true }).click();
  await expect(form).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Requests', exact: true })).toBeVisible();
});

test('siblings use shared recorded parents and preserve protected identities on mobile', async ({ page, request }) => {
  const headers = { 'x-actor-id': 'a-admin' };
  const created: { id: string; name: string }[] = [];
  for (const [displayName, birthYear, parents] of [
    ['Recorded sibling fixture', 1982, ['p012', 'p013']],
    ['Protected sibling fixture', 2020, ['p012']],
  ] as const) {
    const response = await request.post('/api/people', { headers, data: { displayName, birthYear } });
    expect(response.status()).toBe(201);
    const person = await response.json();
    created.push({ id: person.id, name: displayName });
    for (const fromId of parents) {
      const linked = await request.post('/api/relationships', { headers, data: { type: 'parent', fromId, toId: person.id, status: 'current', startDate: null, endDate: null } });
      expect(linked.status()).toBe(201);
    }
  }
  await page.goto('/');
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  const siblings = page.locator('.family-generation').filter({ has: page.getByRole('heading', { name: 'Siblings', exact: true }) });
  await expect(siblings.locator('.family-node').filter({ hasText: created[0].id })).toHaveCount(1);
  await expect(siblings).toContainText(created[0].name);
  await expect(siblings.locator('.family-node').filter({ hasText: created[1].id })).toContainText('Private minor');
  await expect(page.getByText(created[1].name, { exact: true })).toHaveCount(0);
  await expect(siblings.locator('.family-node').filter({ hasText: 'p001' })).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  mkdirSync('.scratch/captures/consent', { recursive: true });
  await page.screenshot({ path: '.scratch/captures/consent/mobile-profile.png', fullPage: true });
});

test('person editing is inline, cancellation keeps the saved profile and saving updates it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'My profile', exact: true }).click();
  await page.getByRole('button', { name: 'Edit person', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const form = page.getByRole('region', { name: 'Edit person details' });
  await form.getByLabel('Display name').fill('Cancelled profile draft');
  page.once('dialog', confirmation => confirmation.accept());
  await form.getByRole('button', { name: 'Cancel editing', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Henry Otim', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit person', exact: true }).click();
  await form.getByLabel('Display name').fill('Henry inline update');
  await form.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Henry inline update', exact: true })).toBeVisible();
  await expect(form).toHaveCount(0);
});
