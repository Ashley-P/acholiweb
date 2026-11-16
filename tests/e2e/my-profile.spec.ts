import { test, expect } from './fixtures';

test.beforeEach(async ({ request }, testInfo) => {
  const response = await request.post('/api/reset', { headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' } });
  expect(response.ok()).toBeTruthy();
});

test('My profile follows the acting member and family navigation returns to the directory context', async ({ page }, testInfo) => {
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  const ownProfile = navigation.getByRole('button', { name: 'My profile', exact: true });
  await expect(ownProfile).toBeVisible();
  await expect(navigation.getByRole('button').nth(0)).toHaveText(/Overview/);
  await expect(navigation.getByRole('button').nth(1)).toHaveText(/My profile/);
  await expect(navigation.getByRole('button').nth(2)).toHaveText(/People & families/);
  await ownProfile.click();
  await expect(ownProfile).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.breadcrumb strong')).toHaveText('My profile');
  await expect(page.getByRole('heading', { name: 'Henry Otim', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit person', exact: true })).toBeEnabled();
  await page.getByRole('combobox', { name: 'Demo identity' }).selectOption('a-steward');
  await expect(page.getByRole('heading', { name: 'Grace Atim', exact: true })).toBeVisible();
  await expect(ownProfile).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'Henry Otim', exact: true })).toHaveCount(0);
  await page.locator('.family-node').filter({ hasText: 'p007' }).click();
  await expect(navigation.getByRole('button', { name: 'People & families', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'Daniel Owor', exact: true })).toBeVisible();
  await ownProfile.click();
  await expect(page.getByRole('heading', { name: 'Grace Atim', exact: true })).toBeVisible();
  await navigation.getByRole('button', { name: 'People & families', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search people' }).fill('Grace Atim');
  await page.locator('.person-card').filter({ hasText: 'p002' }).click();
  await expect(ownProfile).toHaveAttribute('aria-current', 'page');
  await navigation.getByRole('button', { name: 'People & families', exact: true }).click();
  await page.getByRole('combobox', { name: 'Demo identity' }).selectOption('a-basic');
  await expect(navigation.getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute('aria-current', 'page');
  await ownProfile.click();
  await expect(page.getByRole('heading', { name: 'Ruth Akello', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Edit professional profile', exact: true })).toBeDisabled();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('my-profile-mobile.png'), fullPage: true });
});

test('My profile retains unsaved edits and stays selected after saving personal details', async ({ page }, testInfo) => {
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  const ownProfile = navigation.getByRole('button', { name: 'My profile', exact: true });
  await ownProfile.click();
  await page.getByRole('button', { name: 'Edit person', exact: true }).click();
  const editor = page.getByRole('region', { name: 'Edit person details' });
  await editor.getByLabel('Display name').fill('Henry Otim navigation review');
  page.once('dialog', confirmation => confirmation.dismiss());
  await editor.getByRole('button', { name: 'Cancel editing', exact: true }).click();
  await expect(editor).toBeVisible();
  await expect(editor.getByLabel('Display name')).toHaveValue('Henry Otim navigation review');
  await editor.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(editor).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Henry Otim navigation review', exact: true })).toBeVisible();
  await expect(ownProfile).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Edit person', exact: true }).click();
  await editor.getByLabel('Display name').fill('Discarded navigation draft');
  page.once('dialog', confirmation => confirmation.accept());
  await editor.getByRole('button', { name: 'Cancel editing', exact: true }).click();
  await expect(editor).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Henry Otim navigation review', exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('my-profile-desktop.png'), fullPage: true });
});
