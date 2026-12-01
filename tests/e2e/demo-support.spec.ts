import { expect, test } from './fixtures';

test('What’s New lists dated release summaries above the Credits navigation group', async ({ page }) => {
  await page.goto('/');
  const support = page.getByRole('navigation', { name: 'Support' });
  await expect(support.getByRole('button')).toHaveText(['What’s New', 'Credits', 'Send feedback']);
  const whatsNew = support.getByRole('button', { name: 'What’s New' });
  await whatsNew.focus();
  await page.keyboard.press('Enter');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { name: 'What’s New', level: 1 })).toBeVisible();
  await expect(whatsNew).toHaveAttribute('aria-current', 'page');
  const releases = main.getByRole('article');
  await expect(releases.getByRole('heading')).toHaveText(['0.12.1', '0.12.0', '0.11.0', '0.10.0', '0.9.0', '0.8.0']);
  await expect(releases.first().locator('time')).toHaveAttribute('datetime', '2026-12-01');
  await expect(releases.first()).toContainText('1 December 2026');
  await expect(releases.first()).toContainText('Drag to pan Family Explorer');
  await expect(releases.first()).toContainText('A site-wide notice');
  await expect(releases.nth(1)).toContainText('Henry Otim');
  await support.getByRole('button', { name: 'Credits', exact: true }).click();
  await expect(main.getByRole('heading', { name: 'Credits', level: 1 })).toBeVisible();
});

test('training labels and contextual help stay available across the demo', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.rail-demo-meta')).toContainText('0.12.1');
  const banner = page.locator('.training-banner');
  const help = banner.getByRole('button', { name: 'Help', exact: true });
  const guide = page.getByRole('dialog', { name: 'User guide' });
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  for (const topic of ['Overview', 'My profile', 'People & families', 'Skills & businesses', 'Requests', 'Visualisations']) {
    await navigation.getByRole('button', { name: topic, exact: true }).click();
    await expect(banner.getByText('Training', { exact: true })).toBeInViewport();
    await expect(banner.getByText('Synthetic data', { exact: true })).toBeInViewport();
    await help.click();
    await expect(guide.getByRole('heading', { name: topic, exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(guide).toBeHidden();
    await expect(help).toBeFocused();
  }

  await help.click();
  await page.keyboard.press('Tab');
  const topics = guide.getByLabel('Guide topic');
  await expect(topics).toBeFocused();
  await topics.press('ArrowUp');
  await expect(guide.getByRole('heading', { name: 'Requests', exact: true })).toBeVisible();
  await guide.getByRole('button', { name: 'Close dialog' }).click();
  await navigation.getByRole('button', { name: 'Overview', exact: true }).click();
  await page.getByRole('button', { name: 'Scenario guide', exact: true }).click();
  await expect(page.getByRole('dialog', { name: /Scenario guide/ })).toBeVisible();
});

test('mobile navigation reaches credits, feedback and help for supported views', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const support = page.getByRole('navigation', { name: 'Support' });
  await support.getByRole('button', { name: 'Credits', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Credits', level: 1 })).toBeVisible();
  const team = page.getByRole('region', { name: 'Our team' });
  const sources = page.getByRole('region', { name: 'Sources' });
  await expect(team.getByRole('heading', { name: 'Our team', level: 2 })).toBeVisible();
  await expect(sources.getByRole('heading', { name: 'Sources', level: 2 })).toBeVisible();
  await expect(sources.getByRole('link', { name: 'GeoNames', exact: true })).toBeVisible();
  await expect(sources.getByRole('link', { name: 'Blue Marble: Next Generation' })).toHaveAttribute('href', 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/');
  await expect(sources.getByRole('link', { name: 'Credits and source limitations' })).toHaveAttribute('href', 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/');
  await expect(sources.getByRole('link', { name: 'CC BY 4.0', exact: true })).toHaveCount(2);
  await expect(page.getByText('Invented people. Real connections', { exact: false })).toHaveCount(0);

  const feedback = support.getByRole('button', { name: 'Send feedback', exact: true });
  await feedback.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Send feedback' });
  await expect(dialog).toBeInViewport();
  await expect(dialog.getByText(/feedback address is pending/)).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Open email draft', exact: true })).toBeDisabled();
  await page.keyboard.press('Tab');
  const textbox = dialog.getByRole('textbox', { name: 'Your feedback' });
  await expect(textbox).toBeFocused();
  await page.keyboard.type('A draft suggestion');
  await expect(textbox).toHaveValue('A draft suggestion');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(feedback).toBeFocused();
  await feedback.click();
  await expect(textbox).toHaveValue('');
  await dialog.getByRole('button', { name: 'Close dialog' }).click();

  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await navigation.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  const guide = page.getByRole('dialog', { name: 'User guide' });
  await expect(guide.getByRole('heading', { name: 'Visualisations', exact: true })).toBeVisible();
  await expect(guide.getByText(/follow recorded relatives in Family explorer/)).toBeVisible();
});
