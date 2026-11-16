import { expect, test } from './fixtures';

test.beforeEach(async ({ page, request }) => {
  expect(
    (
      await request.post('/api/reset', { headers: { 'x-actor-id': 'a-admin' }, data: { confirmation: 'RESET' } })
    ).ok(),
  ).toBeTruthy();
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'More views', exact: true }).click();
  await page.getByRole('button', { name: 'Comparisons', exact: true }).click();
});

test('comparison groups count distinct people and businesses with explicit denominators', async ({
  page,
}, info) => {
  await page.getByLabel('Demo identity').selectOption('a-steward');
  const sectors = page
    .locator('section.vis-chart')
    .filter({ has: page.getByRole('heading', { name: 'Business sectors' }) });
  await expect(
    sectors.getByRole('button', { name: 'Group A, Business support, 2 of 20 people', exact: true }),
  ).toBeVisible();
  await page.getByLabel('Sector measure').selectOption('businesses');
  const sector = sectors.getByRole('button', {
    name: 'Group A, Business support, 2 of 10 businesses',
    exact: true,
  });
  await sector.click();
  await expect(page.getByRole('heading', { name: 'Group A · Business support · 2 businesses' })).toBeVisible();
  await expect(page.locator('.vis-group')).toContainText('2 eligible people');
  await page.getByLabel('Close group').click();
  await page.getByRole('combobox', { name: 'Measure', exact: true }).selectOption('percent');
  await expect(sector).toHaveText('20.0%');
  await page.getByText(/^Comparison groups ·/).click();
  const second = page.getByRole('group', { name: 'Filter group B' });
  await second.getByLabel('Group name').fill('London sample');
  await second.getByLabel('Search', { exact: true }).fill('p018');
  await second.getByRole('combobox', { name: 'Place', exact: true }).selectOption('London, United Kingdom');
  const residence = page.locator('section.vis-chart').filter({
    has: page.getByRole('heading', { name: 'Current residence', exact: true }),
  });
  await expect(residence.locator('.vis-rank b').first()).toHaveText('London, United Kingdom');
  await expect(
    page
      .getByRole('button', { name: 'London sample, London, United Kingdom, 1 of 1 person', exact: true })
      .first(),
  ).toBeVisible();
  await page.getByText(/^Comparison groups ·/).click();
  await page.screenshot({ path: info.outputPath('comparisons.png'), fullPage: true });
});

test('flow inspects actual endpoint pairs and responsive views stay reachable', async ({ page }, info) => {
  await page.getByRole('button', { name: 'Connections flow', exact: true }).click();
  await page.getByLabel('Search people in visualisations').fill('p018');
  await page.getByLabel('Recorded endpoints').selectOption('birthplace');
  await page.getByRole('button', { name: 'Manchester, United Kingdom → London, United Kingdom 1 person' }).click();
  await expect(page.locator('.vis-group')).toContainText('Morgan Ellis');
  await page.getByLabel('Close group').click();
  await page.getByRole('button', { name: 'Clear all', exact: true }).click();
  await page.screenshot({ path: info.outputPath('flow.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const view of [
    'Diaspora globe',
    'Community network',
    'Constellations',
    'Community galaxy',
    'Connections flow',
    'Relationship matrix',
  ]) {
    await page.getByRole('button', { name: view, exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Desktop required' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open Comparisons' })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Open Comparisons' }).click();
  await expect(page.getByRole('heading', { name: 'Business sectors' })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    .toBeTruthy();
});

test('switching identities purges private searches and rendered details before the new projection arrives', async ({
  page,
}) => {
  await page.getByLabel('Demo identity').selectOption('a-steward');
  await page.getByLabel('Search people in visualisations').fill('Sam Ocen');
  await page.getByRole('button', { name: 'Inspect Sam Ocen p005' }).click();
  await page.getByRole('button', { name: 'Connections flow', exact: true }).click();
  let release!: () => void;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  await page.route('**/api/visualisations', async (route) => {
    await gate;
    await route.continue();
  });
  const loading = page.waitForRequest(
    (req) => req.url().endsWith('/api/visualisations') && req.headers()['x-actor-id'] === 'a-basic',
  );
  await page.getByLabel('Demo identity').selectOption('a-basic');
  await loading;
  try {
    await expect(page.getByText('Sam Ocen', { exact: true })).toHaveCount(0);
    await expect(page.getByLabel('Search people in visualisations')).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.getByRole('heading', { name: 'Connections flow', exact: true })).toBeVisible();
  await expect(page.getByLabel('Search people in visualisations')).toHaveValue('');
  await expect(page.getByLabel('Selected person')).toContainText('Private minor');
  await expect(page.locator('.visualisations')).not.toContainText('Sam Ocen');
});

test('inspected groups follow the current cohort and a compatible flow profile return', async ({page}) => {
  await page.locator('.vis-chart').first().getByRole('button').first().click();
  await expect(page.locator('.vis-group')).toBeVisible();
  await page.getByText(/^Comparison groups ·/).click();
  await page.getByRole('group',{name:'Filter group A'}).getByLabel('Search',{exact:true}).fill('p018');
  await expect(page.locator('.vis-group')).toHaveCount(0);
  await page.getByRole('button',{name:'Connections flow',exact:true}).click();
  await page.getByRole('button',{name:'Next pairs'}).click();
  const rows=page.locator('.vis-flow .vis-members');
  const pairTitle=await rows.getByRole('button').first().innerText();
  await rows.getByRole('button').first().click();
  const group=page.locator('.vis-group');
  const title=await group.getByRole('heading').innerText();
  await group.getByRole('button',{name:/Inspect /}).first().click();
  await page.getByRole('button',{name:'Open profile'}).click();
  await page.getByRole('button',{name:/Back to Visualisations/}).click();
  await expect(rows.getByRole('button').first()).toHaveText(pairTitle);
  await expect(group.getByRole('heading')).toHaveText(title);
  await page.getByRole('combobox',{name:'Recorded endpoints'}).selectOption('birthplace');
  await expect(group).toHaveCount(0);
});
