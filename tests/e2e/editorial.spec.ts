import { expect, test } from './fixtures';

test('editorial links, source anchors and browser Back return to the registry workspace', async ({ page }) => {
  await page.goto('/');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: /Global Census of Acholiland/ })).toBeVisible();
  await expect(main.locator('.overview-stats > div').filter({ hasText: 'People in the registry' }).locator('dd')).toHaveText('20');

  const history = main.getByRole('link', { name: /Who are the Acholi/ });
  await history.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\?read=history$/);
  await expect(main.getByRole('heading', { name: 'Who are the Acholi?' })).toBeVisible();
  await expect(main).toBeFocused();

  await main.getByRole('link', { name: 'Jump to the historical timeline' }).click();
  await expect(page).toHaveURL(/#historical-timeline$/);
  await expect(main.getByRole('heading', { name: 'A historical timeline', exact: true })).toBeInViewport();
  await main.getByRole('link', { name: 'Reference 1', exact: true }).first().click();
  await expect(page.locator('#ref1')).toBeInViewport();
  await page.goBack();
  await page.goBack();
  await page.goBack();
  await expect(main.getByRole('heading', { name: /Global Census of Acholiland/ })).toBeVisible();
  await main.getByRole('button', { name: 'Explore people & families' }).click();
  await expect(main.getByRole('heading', { name: 'People & families', exact: true })).toBeVisible();
  await expect(main.getByRole('searchbox')).toBeVisible();
  await expect(main).toBeFocused();
});

test('mobile dark theme persists and the directory keeps its source labels', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/?read=directory');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'Prominent Acholi in 2026' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(main.getByRole('status')).toHaveText('124 of 124 entries');
  await expect(main.getByText('S41 (owner list)', { exact: true }).first()).toBeVisible();
  const filter = main.getByRole('searchbox', { name: 'Filter the directory' });
  for (const query of ['Acana', 'Ker Kwaro Acholi', 'vice chancellor']) {
    await filter.fill(query);
    await expect(main.getByRole('status')).toHaveText(/^[1-9]\d? of 124 entries$/i);
  }
  await filter.fill('no such institutional role');
  await expect(main.getByText('No entries match your search.')).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await main.getByRole('button', { name: 'Back to Overview' }).click();
  await expect(main.getByRole('heading', { name: /Global Census of Acholiland/ })).toBeVisible();
});
