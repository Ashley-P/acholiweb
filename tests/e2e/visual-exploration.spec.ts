import { expect, test } from './fixtures';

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

test('exploration survives a profile detour and an identity change, and clears on a registry switch', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click({ timeout: 4000 });
  await page.getByRole('button', { name: 'More views', exact: true }).click();
  await page.getByRole('button', { name: 'Comparisons', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Comparisons', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Search people in visualisations').fill('p001');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Find a person').fill('p001');
  await page
    .getByRole('button', { name: /Inspect .*p001/i })
    .first()
    .click();
  await page.getByRole('button', { name: 'Open profile', exact: true }).click();
  await page.getByRole('button', { name: 'Edit person', exact: true }).click();
  await page.getByLabel('Display name').fill('Henry revised');
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('button', { name: /Back to Visualisations/ }).click();
  await expect(page.getByLabel('Display name')).toHaveValue('Henry revised');
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Henry revised' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to Visualisations', exact: false }).click();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await expect(page.getByLabel('Search people in visualisations')).toHaveValue('p001');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await expect(page.getByLabel('Selected person')).toContainText('Henry revised');
  await expect(page.getByRole('button', { name: 'Open profile', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'More views', exact: true }).click();
  await page.getByRole('button', { name: 'Relationship matrix', exact: true }).click();
  await page.getByLabel('Demo identity').selectOption('a-admin');
  await expect(page.getByRole('heading', { name: 'Relationship matrix', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('population');
  await expect(page.getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await expect(page.getByLabel('Find a person')).toHaveValue('');
  await expect(page.getByRole('heading', { name: 'Diaspora globe', exact: true })).toBeVisible();
});

test('a globe camera survives refresh and a profile round trip, with independent presentation and motion controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'Diaspora globe', exact: true }).click();
  const atlas = page.locator('.atlas-map');
  await expect(atlas).toHaveAttribute('data-atlas-ready', 'true', { timeout: 20000 });
  await expect(page.getByRole('button', { name: 'Resume motion' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Atlas controls' }).click();
  await page.getByLabel('Show recorded endpoint arcs').uncheck();
  await page.getByRole('button', { name: 'Atlas controls' }).click();
  await page.getByLabel('Find a person').fill('p001');
  await page.getByRole('button', { name: 'Inspect Henry Otim p001' }).click();
  const globe = page.getByLabel('Rotatable 3D residence globe');
  await globe.focus();
  await page.keyboard.press('ArrowRight');
  await expect(atlas).toHaveAttribute('data-camera', /.+/, { timeout: 10000 });
  const firstCamera = await atlas.getAttribute('data-camera');
  await page.getByLabel('Find a person').fill('p002');
  await page.getByRole('button', { name: /Inspect .+ p002$/ }).click();
  await expect(page.getByRole('complementary', { name: 'Selected person' })).toContainText('p002');
  await page.getByRole('button', { name: '← Back', exact: true }).click();
  await expect(page.getByRole('complementary', { name: 'Selected person' })).toContainText('p001');
  await expect(atlas).toHaveAttribute('data-camera', firstCamera!);
  const reload = page.waitForResponse((r) => r.url().endsWith('/api/visualisations') && r.ok());
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await reload;
  const camera = await atlas.getAttribute('data-camera');
  await page.getByRole('button', { name: 'Open profile', exact: true }).click();
  await page.getByRole('button', { name: /Back to Visualisations/ }).click();
  await expect(atlas).toHaveAttribute('data-atlas-ready', 'true', { timeout: 20000 });
  await expect(atlas).toHaveAttribute('data-camera', camera!);
  await page.getByRole('button', { name: 'Reset view', exact: true }).click();
  await expect(atlas).not.toHaveAttribute('data-camera', camera!);
  await page.getByRole('button', { name: 'Atlas controls' }).click();
  await expect(page.getByLabel('Show recorded endpoint arcs')).not.toBeChecked();
  await page.getByRole('button', { name: 'Resume motion' }).click();
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await expect(page.getByRole('button', { name: 'Resume motion' })).toBeVisible();
});
