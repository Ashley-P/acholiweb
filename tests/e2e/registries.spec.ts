import { expect, test } from './fixtures';
import { writeFileSync } from 'node:fs';

test.beforeEach(async ({ request }, testInfo) => {
  expect((await request.post('/api/reset', { headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' } })).ok()).toBeTruthy();
});

test('reset preview uses the available Population baseline when saved metadata is older', async ({ page }) => {
  // HTTP persistence tests cover real older files; this fixture checks the UI's
  // interpretation of that supported bootstrap metadata without resetting data.
  await page.route('**/api/bootstrap', async route => {
    const response = await route.fetch();
    const value = await response.json();
    await route.fulfill({ response, json: value.registry?.id === 'population' ? { ...value, baselineVersion: '1.0.0' } : value });
  });
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('population');
  await expect(page.getByRole('combobox', { name: 'Registry', exact: true })).toHaveValue('population');
  await page.getByRole('combobox', { name: 'Demo identity', exact: true }).selectOption('a-admin');
  await page.getByRole('navigation').getByRole('button', { name: 'Demo administration', exact: true }).click();
  await expect(page.getByText('Baseline version 1.1.0', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Reset demo', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Reset Population demo' });
  await expect(dialog.getByText('Seed baseline 1.1.0.', { exact: false })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close dialog', exact: true }).click();
});

test('registry selection is visible and its guide explains the reset scenarios', async ({ page }, testInfo) => {
  await page.goto('/');
  const selector = page.getByRole('combobox', { name: 'Registry', exact: true });
  await expect(selector).toBeVisible();
  await expect(selector).toHaveValue('scenario');
  await selector.focus();
  await selector.press('Home');
  await selector.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(selector).toHaveValue('population');
  await expect(page.locator('.overview-stats > div').filter({ hasText: 'People in the registry' }).locator('dd')).toHaveText('5,000');
  await expect(selector).toBeEnabled();
  await selector.focus();
  await selector.press('Home');
  await page.keyboard.press('Enter');
  await expect(selector).toHaveValue('scenario');
  const guideButton = page.getByRole('button', { name: 'Scenario guide', exact: true });
  await expect(guideButton).toBeEnabled();
  await guideButton.focus();
  await guideButton.press('Enter');
  const guide = page.getByRole('dialog', { name: 'Scenario guide — Scenario demo' });
  await expect(guide).toBeVisible();
  await expect(guide).toContainText('reset baseline');
  await expect(guide.getByRole('heading', { name: 'Family explorer', exact: true })).toBeVisible();
  await expect(guide.getByRole('button', { name: 'Close dialog', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(guide).not.toBeVisible();
  await expect(guideButton).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await guideButton.press('Enter');
  await expect(guide).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(await guide.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('guide-mobile.png') });
  const finalScenario = guide.getByRole('heading', { name: 'Reset registry', exact: true });
  await finalScenario.scrollIntoViewIfNeeded();
  await expect(finalScenario).toBeInViewport();
  await expect(guide.locator('section').last().getByText('Expected result:', { exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('guide-mobile-reset.png') });
  await page.keyboard.press('Escape');
  await expect(guideButton).toBeFocused();
});

test('a global switch discards drafts in other tabs and preserves separate saved core records', async ({ page, request }, testInfo) => {
  expect((await request.patch('/api/people/p001', { headers: { 'x-actor-id': 'a-review' }, data: { displayName: 'Scenario saved marker' } })).ok()).toBeTruthy();
  await page.goto('/');
  const other = await page.context().newPage();
  await other.goto('/');
  const dialogs: string[] = [];
  page.on('dialog', dialog => { dialogs.push(dialog.message()); void dialog.dismiss(); });
  await page.getByRole('navigation').getByRole('button', { name: 'My profile', exact: true }).click();
  await page.getByRole('button', { name: 'Edit person', exact: true }).click();
  const editor = page.getByRole('region', { name: 'Edit person details' });
  await editor.getByLabel('Display name').fill('Discard this registry draft');
  const switchStartedAt = performance.now();
  const measuredAt = new Date().toISOString();
  await other.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('population');
  await expect(page.getByRole('combobox', { name: 'Registry', exact: true })).toHaveValue('population');
  for (const tab of [page, other]) {
    await expect(tab.getByRole('navigation').getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(tab.getByRole('combobox', { name: 'Demo identity', exact: true })).toHaveValue('a-review');
    await expect(tab.locator('.overview-stats > div').filter({ hasText: 'People in the registry' }).locator('dd')).toHaveText('5,000');
    await expect(tab.getByText('Scenario saved marker', { exact: true })).toHaveCount(0);
  }
  await expect(editor).toHaveCount(0);
  expect(dialogs).toEqual([]);
  const renderedCharts = ['Current residence', 'Ancestral / home area', 'Skills & professions', 'Business sectors'];
  for (const title of renderedCharts) {
    const chart = page.locator('.chart-panel').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
    await expect(chart).toBeVisible();
    await expect(chart.locator('.bar-chart button').first()).toBeVisible();
  }
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  writeFileSync(testInfo.outputPath('population-browser.json'), JSON.stringify({
    measuredAt,
    durationMs: Math.round((performance.now() - switchStartedAt) * 10) / 10,
    browser: 'headless Chromium',
    viewport: { width: 1440, height: 1000 },
    registry: 'population',
    people: 5000,
    start: 'Before a second tab submits the Scenario to Population selection',
    end: 'Both tabs show 5,000 people; the receiving tab renders nonempty geography, skills and business charts, followed by two animation frames',
    renderedCharts,
    preparation: 'The two-journey measurement run opens Population in the preceding keyboard journey; an isolated execution of this test may include first creation. Includes cross-tab polling and real HTTP rendering.',
    interpretation: 'One end-to-end observation with assertion overhead; no speed threshold or performance guarantee',
  }, null, 2) + '\n');
  await page.screenshot({ path: testInfo.outputPath('population-overview.png'), fullPage: true });
  await other.getByRole('button', { name: 'Scenario guide', exact: true }).click();
  const guide = other.getByRole('dialog', { name: 'Scenario guide — Population demo' });
  await expect(guide).toContainText('5,000 people');
  await other.screenshot({ path: testInfo.outputPath('guide-desktop.png'), fullPage: true });
  await guide.getByRole('button', { name: 'Close dialog', exact: true }).click();
  await other.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => other.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await other.screenshot({ path: testInfo.outputPath('selector-mobile.png'), fullPage: true });
  await page.getByRole('navigation').getByRole('button', { name: 'People & families', exact: true }).click();
  await expect(page.locator('.results-heading')).toContainText('5000');
  await page.getByRole('searchbox', { name: 'Search people' }).fill('Scenario saved marker');
  await expect(page.locator('.person-card')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('scenario');
  await expect(other.getByRole('combobox', { name: 'Registry', exact: true })).toHaveValue('scenario');
  await page.getByRole('navigation').getByRole('button', { name: 'My profile', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Scenario saved marker', exact: true })).toBeVisible();
  await other.close();
});

test('identities stay tab-local and a missing Population actor falls back to Henry in Scenario', async ({ page, request }, testInfo) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('population');
  await expect(page.getByRole('combobox', { name: 'Registry', exact: true })).toHaveValue('population');
  await expect(page.locator('.overview-stats > div').filter({ hasText: 'People in the registry' }).locator('dd')).toHaveText('5,000');
  const actors = (await (await request.get('/api/bootstrap')).json()).accounts as { id: string; scenario: string | null }[];
  const generated = actors.find(actor => !actor.scenario);
  expect(generated).toBeTruthy();
  const other = await page.context().newPage();
  await other.goto('/');
  await other.getByRole('combobox', { name: 'Demo identity', exact: true }).selectOption('a-steward');
  await page.getByRole('combobox', { name: 'Demo identity', exact: true }).selectOption(generated!.id);
  await page.getByRole('navigation').getByRole('button', { name: 'My profile', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit person', exact: true })).toBeVisible();
  await expect(other.getByRole('combobox', { name: 'Demo identity', exact: true })).toHaveValue('a-steward');
  await other.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('scenario');
  await expect(page.getByRole('combobox', { name: 'Registry', exact: true })).toHaveValue('scenario');
  await expect(page.getByRole('combobox', { name: 'Demo identity', exact: true })).toHaveValue('a-review');
  await expect(other.getByRole('combobox', { name: 'Demo identity', exact: true })).toHaveValue('a-steward');
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute('aria-current', 'page');
  await other.close();
});

test('late real save responses cannot close or unlock a new registry editor', async ({ page, request }, testInfo) => {
  const gate = () => {
    let release!: () => void;
    const promise = new Promise<void>(resolve => { release = resolve; });
    return { promise, release };
  };
  const oldSaved = gate(), releaseOld = gate(), newSaved = gate(), releaseNew = gate();
  await page.route('**/api/people/p001', async route => {
    if (route.request().method() !== 'PATCH') { await route.continue(); return; }
    const response = await route.fetch();
    const old = route.request().postDataJSON().displayName === 'Scenario late-response marker';
    if (old) { oldSaved.release(); await releaseOld.promise; }
    else { newSaved.release(); await releaseNew.promise; }
    await route.fulfill({ response });
  });
  await page.goto('/');
  const other = await page.context().newPage();
  await other.goto('/');
  try {
    await page.getByRole('navigation').getByRole('button', { name: 'My profile', exact: true }).click();
    await page.getByRole('button', { name: 'Edit person', exact: true }).click();
    const editor = page.getByRole('region', { name: 'Edit person details' });
    await editor.getByLabel('Display name').fill('Scenario late-response marker');
    await editor.getByRole('button', { name: 'Save changes', exact: true }).click();
    await oldSaved.promise;
    await other.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('population');
    await expect(page.getByRole('combobox', { name: 'Registry', exact: true })).toHaveValue('population');
    await expect(editor).toHaveCount(0);
    await page.getByRole('navigation').getByRole('button', { name: 'My profile', exact: true }).click();
    await page.getByRole('button', { name: 'Edit person', exact: true }).click();
    await editor.getByLabel('Display name').fill('Population pending-save marker');
    await editor.getByRole('button', { name: 'Save changes', exact: true }).click();
    await newSaved.promise;
    const oldResponse = page.waitForResponse(response => response.url().endsWith('/api/people/p001') && response.request().method() === 'PATCH' && response.request().postDataJSON().displayName === 'Scenario late-response marker');
    releaseOld.release();
    await (await oldResponse).finished();
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    await expect(editor.getByLabel('Display name')).toHaveValue('Population pending-save marker');
    await expect(page.getByRole('combobox', { name: 'Registry', exact: true })).toBeDisabled();
    await expect(editor.getByRole('button', { name: 'Saving…', exact: true })).toBeDisabled();
    await expect(page.locator('.toast')).toBeEmpty();
    releaseNew.release();
    await expect(page.getByRole('heading', { name: 'Population pending-save marker', exact: true })).toBeVisible();
    expect((await (await request.get('/api/people/p001', { headers: { 'x-actor-id': 'a-review' } })).json()).displayName).toBe('Population pending-save marker');
    await other.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('scenario');
    await expect(page.getByRole('combobox', { name: 'Registry', exact: true })).toHaveValue('scenario');
    expect((await (await request.get('/api/people/p001', { headers: { 'x-actor-id': 'a-review' } })).json()).displayName).toBe('Scenario late-response marker');
  } finally {
    releaseOld.release(); releaseNew.release();
    await other.close();
  }
});
