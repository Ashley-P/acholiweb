import { expect, test } from './fixtures';

test.beforeEach(async ({ request }) => {
  expect(
    (
      await request.post('/api/reset', { headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' } })
    ).ok(),
  ).toBe(true);
});

test('family tree expands a third recorded generation, collapses the branch and offers radial inspection', async ({
  page,
  request,
}, testInfo) => {
  const relative = await request.post('/api/people/p014/relatives', {
    headers: { 'x-actor-id': 'a-admin' },
    data: {
      kind: 'parent',
      person: { displayName: 'Third generation fixture', birthYear: 1906 },
      status: 'current',
    },
  });
  expect(relative.ok()).toBe(true);
  await page.goto('/');
  await page
    .getByRole('button', { name: /Visualisations/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'More views', exact: true }).click();
  await page.getByRole('button', { name: 'Family explorer', exact: true }).click();
  await page.getByRole('button', { name: 'Expand David Ogena p012' }).click();
  await page.getByRole('button', { name: 'Expand Henry Omara p014' }).click();
  await expect(page.getByRole('button', { name: /Inspect relative Third generation fixture/ })).toBeVisible();
  await page.getByRole('button', { name: 'Collapse David Ogena p012' }).click();
  await expect(page.getByRole('button', { name: /Inspect relative Third generation fixture/ })).toHaveCount(0);
  await page.getByLabel('Family arrangement').selectOption('radial');
  await expect(page.getByRole('group', { name: 'Radial family diagram' })).toBeVisible();
  await page
    .getByRole('group', { name: 'Radial family diagram' })
    .screenshot({ path: testInfo.outputPath('family-radial.png') });
  await page.getByRole('button', { name: /Radial point Rose Auma p009/ }).focus();
  await page.keyboard.press('Enter');
  await page.setViewportSize({width:390,height:844});
  await expect(page.getByRole('group',{name:'Radial family diagram'})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await expect(page.getByRole('complementary', { name: 'Selected person' })).toContainText('Rose Auma');
});

test('matrix explains direct links, missing disclosures and shared memberships', async ({ page }, testInfo) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: /Visualisations/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'More views', exact: true }).click();
  await page.getByRole('button', { name: 'Relationship matrix', exact: true }).click();
  const pair = (a: string, b: string) =>
    page.getByRole('button', { name: 'Inspect connection ' + a + ' and ' + b });
  await pair('p002', 'p005').click();
  const detail = page.getByRole('region', { name: 'Cell explanation' });
  await expect(detail).toContainText('Grace Atim is a recorded parent of Private minor');
  await page
    .getByRole('region', { name: 'People-by-people matrix' })
    .screenshot({ path: testInfo.outputPath('relationship-matrix.png') });
  await page.getByLabel('Cell meaning').selectOption('skills');
  await pair('p002', 'p005').click();
  await expect(detail).toContainText('Unavailable');
  await page.getByLabel('Cell meaning').selectOption('places');
  await pair('p001', 'p002').click();
  await expect(detail).toContainText('No shared recorded places');
  await page.getByLabel('Cell meaning').selectOption('businesses');
  await pair('p002', 'p008').click();
  await expect(detail).toContainText('No shared visible business');
});
