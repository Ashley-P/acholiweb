import type { Page } from '@playwright/test';
import { expect, test } from './visitor-fixtures';

const registry = (page: Page) => page.getByRole('combobox', { name: 'Registry', exact: true });
const section = (page: Page, name: string) => page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name, exact: true });
const incoming = (page: Page) => page.locator('.request-card').filter({ hasText: 'booking your collective' });

async function enterAsHenry(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await section(page, 'My profile').click();
  await expect(page.getByRole('heading', { name: 'Henry Otim', exact: true })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Demo identity' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Create account' })).toHaveCount(0);
}

async function chooseDataset(page: Page, id: string) {
  await registry(page).selectOption(id);
  await expect(registry(page)).toHaveValue(id);
  await expect(page.getByRole('heading', { name: 'Explore people & families' })).toBeVisible();
}

async function openSavedWork(page: Page) {
  await section(page, 'Skills & businesses').click();
  await page.getByRole('button', { name: 'My saved work' }).click();
}

test('two visitors retain private progress across switches, decisions, refresh and confirmed reset', async ({ browser, page, baseURL }) => {
  test.setTimeout(60_000);
  const secondContext = await browser.newContext({ baseURL });
  try {
    const second = await secondContext.newPage();
    await Promise.all([enterAsHenry(page), enterAsHenry(second)]);
    await section(second, 'Requests').click();
    await expect(incoming(second).getByRole('button', { name: 'Approve' })).toBeVisible();

    await chooseDataset(page, 'population');
    await openSavedWork(page);
    await page.getByRole('button', { name: 'Edit business', exact: true }).first().click();
    const editBusiness = page.getByRole('dialog', { name: 'Edit business' });
    await editBusiness.getByLabel('Business name').fill('Henry’s Saturday market stall');
    await editBusiness.getByRole('button', { name: 'Save business' }).click();
    await expect(page.getByRole('heading', { name: 'Henry’s Saturday market stall' })).toBeVisible();
    await expect(registry(second)).toHaveValue('scenario');

    await chooseDataset(page, 'scenario');
    await section(page, 'People & families').click();
    await page.getByRole('searchbox', { name: 'Search people' }).fill('Grace Atim');
    await page.locator('.person-card').filter({ hasText: 'p002' }).click();
    await page.getByRole('button', { name: 'Request access', exact: true }).first().click();
    const requestAccess = page.getByRole('dialog', { name: 'Request information access' });
    await requestAccess.getByLabel('Reason for this request').fill('Arrange a visit to the market');
    await requestAccess.getByRole('button', { name: 'Send request' }).click();
    await expect(requestAccess).toHaveCount(0);
    await section(page, 'Requests').click();
    await page.getByRole('button', { name: 'My outgoing requests' }).click();
    const sent = page.locator('.request-card').filter({ hasText: 'Arrange a visit to the market' });
    await expect(sent).toContainText('pending');
    await expect(sent.getByRole('button', { name: 'Approve' })).toHaveCount(0);
    await page.getByRole('button', { name: /For my decision/ }).click();
    await incoming(page).getByRole('button', { name: 'Approve' }).click();
    await expect(incoming(page)).toContainText('approved');
    await Promise.all([page.reload(), second.reload()]);
    for (const tab of [page, second]) {
      await expect(registry(tab)).toHaveValue('scenario');
      await section(tab, 'Requests').click();
    }
    await expect(incoming(page)).toContainText('approved');
    await expect(incoming(second).getByRole('button', { name: 'Approve' })).toBeVisible();

    // Make a distinguishing edit in the other browser as well, so a global reset would be detectable.
    await second.getByRole('button', { name: 'Turn demo subscription off' }).click();
    await expect(second.getByRole('button', { name: 'Turn demo subscription on' })).toBeVisible();
    await page.getByRole('button', { name: 'Start over' }).click();
    const reset = page.getByRole('dialog', { name: 'Reset Scenario demo' });
    await reset.getByLabel('Type RESET to confirm').fill('RESET');
    await reset.getByRole('button', { name: 'Restore original baseline' }).click();
    await expect(reset).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Explore people & families' })).toBeVisible();
    await section(page, 'Requests').click();
    await expect(incoming(page).getByRole('button', { name: 'Approve' })).toBeVisible();
    await page.getByRole('button', { name: 'My outgoing requests' }).click();
    await expect(sent).toHaveCount(0);

    await chooseDataset(page, 'population');
    await openSavedWork(page);
    await expect(page.getByRole('heading', { name: 'Henry’s Saturday market stall' })).toBeVisible();
    await second.reload();
    await expect(registry(second)).toHaveValue('scenario');
    await expect(second.getByRole('button', { name: 'Turn demo subscription on' })).toBeVisible();
    await section(second, 'Requests').click();
    await expect(incoming(second).getByRole('button', { name: 'Approve' })).toBeVisible();
  } finally { await secondContext.close(); }
});
