import { expect, test } from './fixtures';

test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post('/api/reset', { headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' } })
    ).ok(),
  ).toBeTruthy();
});

test('exploration survives a profile detour and an identity change, and clears on a registry switch', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click({ timeout: 4000 });
  await expect(page.getByRole('heading', { name: 'Comparisons', exact: true })).toBeVisible();
  await page.getByLabel('Search people in visualisations').fill('p001');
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
  await expect(page.getByLabel('Search people in visualisations')).toHaveValue('p001');
  await expect(page.getByLabel('Selected person')).toContainText('Henry revised');
  await expect(page.getByRole('button', { name: 'Open profile', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Relationship matrix', exact: true }).click();
  await page.getByLabel('Demo identity').selectOption('a-admin');
  await expect(page.getByRole('heading', { name: 'Relationship matrix', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('population');
  await expect(page.getByRole('button', { name: 'Overview', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await expect(page.getByLabel('Search people in visualisations')).toHaveValue('');
  await expect(page.getByRole('heading', { name: 'Comparisons', exact: true })).toBeVisible();
});

test('a globe camera survives refresh and a profile round trip, with independent presentation and motion controls', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByLabel('Search people in visualisations').fill('p001');
  await page.getByRole('button', { name: 'Inspect Henry Otim p001' }).click();
  await page.getByRole('button', { name: 'Diaspora globe', exact: true }).click();
  const globe = page.getByLabel('Rotatable 3D residence globe');
  await expect(page.getByRole('button', { name: 'Resume motion' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByText('Presentation', { exact: true }).click();
  const size = page.getByRole('combobox', { name: 'Marker size' });
  await size.selectOption('1.5');
  // Compare the globe interior. Chromium can round the clip's bottom row
  // differently after the profile detour scrolls the workspace.
  async function globeImage() {
    const png = (await globe.screenshot()).toString('base64');
    return page.evaluate(async (encoded) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + encoded;
      await img.decode();
      const crop = document.createElement('canvas');
      crop.width = img.width - 4;
      crop.height = img.height - 4;
      crop.getContext('2d')!.drawImage(img, -2, -2);
      return crop.toDataURL();
    }, png);
  }
  const initial = await globeImage();
  await page.getByRole('button', { name: 'Rotate globe east' }).click();
  const rotated = await globeImage();
  expect(rotated).not.toBe(initial);
  const reload = page.waitForResponse((r) => r.url().endsWith('/api/visualisations') && r.ok());
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await reload;
  await page.getByRole('button', { name: 'Open profile', exact: true }).click();
  await page.getByRole('button', { name: /Back to Visualisations/ }).click();
  await expect.poll(async () => (await globeImage()) === rotated).toBe(true);
  await page.getByRole('button', { name: 'Reset view', exact: true }).click();
  await expect.poll(async () => (await globeImage()) === initial).toBe(true);
  await page.getByText('Presentation', { exact: true }).click();
  await expect(size).toHaveValue('1.5');
  await page.getByRole('button', { name: 'Reset presentation' }).click();
  await expect(size).toHaveValue('1');
  await page.getByRole('button', { name: 'Resume motion' }).click();
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await expect(page.getByRole('button', { name: 'Resume motion' })).toBeVisible();
});
