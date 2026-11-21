import { expect, test } from './fixtures';

test.beforeEach(async ({ page, request }) => {
  expect(
    (
      await request.post('/api/reset', {
        headers: { 'x-actor-id': 'a-admin' },
        data: { confirmation: 'RESET' },
      })
    ).ok(),
  ).toBeTruthy();
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'More views', exact: true }).click();
  await page.getByRole('button', { name: 'Comparisons', exact: true }).click();
});

test('comparison groups count distinct people and businesses with explicit denominators', async ({
  page,
}, info) => {
  await page.getByLabel('Demo identity').selectOption('a-steward');
  await expect(page.getByRole('combobox', { name: 'Measure', exact: true })).toHaveValue('percent');
  await page.getByRole('button', { name: 'Recorded skills', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Recorded skills', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Business sectors', exact: true }).click();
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
  await page.getByRole('combobox', { name: 'Measure', exact: true }).selectOption('count');
  await expect(sector).toHaveText('2');
  await sector.click();
  await expect(
    page.getByRole('heading', { name: 'Group A · Business support · 2 businesses' }),
  ).toBeVisible();
  await expect(page.locator('.vis-group')).toContainText('2 eligible people');
  await page.getByLabel('Close group').click();
  await page.getByRole('combobox', { name: 'Measure', exact: true }).selectOption('percent');
  await expect(sector).toHaveText('20.0%');
  await page.getByText(/^Comparison groups ·/).click();
  const second = page.getByRole('group', { name: 'Filter group B' });
  await second.getByLabel('Group name').fill('London sample');
  await second.getByLabel('Search', { exact: true }).fill('p018');
  await second.getByRole('combobox', { name: 'Place', exact: true }).selectOption('London, United Kingdom');
  await page.getByText(/^Comparison groups ·/).click();
  await page.getByRole('button', { name: 'Current residence', exact: true }).click();
  const residence = page.locator('section.vis-chart').filter({
    has: page.getByRole('heading', { name: 'Current residence', exact: true }),
  });
  await expect(residence.locator('.comparison-row strong').first()).toHaveText('London, United Kingdom');
  await expect(
    page
      .getByRole('button', { name: 'London sample, London, United Kingdom, 1 of 1 person', exact: true })
      .first(),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath('comparisons.png'), fullPage: true });
});

test('flow inspects actual endpoint pairs and responsive views stay reachable', async ({ page }, info) => {
  await page.getByRole('button', { name: 'More views' }).click();
  await page.getByRole('button', { name: 'Connections flow', exact: true }).click();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Search people in visualisations').fill('p018');
  await page.keyboard.press('Escape');
  await page.getByLabel('Recorded endpoints').selectOption('birthplace');
  const from = page.getByRole('button', { name: 'Trace origin Manchester, United Kingdom' });
  const to = page.getByRole('button', { name: 'Trace residence London, United Kingdom' });
  const before = await from.boundingBox();
  await to.click();
  await expect(to).toHaveAttribute('aria-pressed', 'true');
  await from.focus();
  await page.keyboard.press('Enter');
  await expect(from).toHaveAttribute('aria-pressed', 'true');
  expect(await from.boundingBox()).toEqual(before);
  await page
    .getByRole('button', { name: 'Manchester, United Kingdom → London, United Kingdom 1 person' })
    .focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.vis-group')).toContainText('Morgan Ellis');
  await page.getByLabel('Close group').click();
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByRole('button', { name: 'Clear all', exact: true }).click();
  await page.keyboard.press('Escape');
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
  await expect(page.getByRole('button', { name: 'Business sectors', exact: true })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    .toBeTruthy();
});

test('country flows group known residences and distinguish unmapped from unavailable', async ({ page, request }, info) => {
  for (const [id, residence] of [['p016', 'Edinburgh, United Kingdom'], ['p019', 'Custom residence, United Kingdom'], ['p020', '']] as const) {
    const update = await request.patch(`/api/people/${id}`, {
      headers: { 'x-actor-id': 'a-admin' },
      data: { birthplace: 'Manchester, United Kingdom', residence },
    });
    expect(update.ok()).toBeTruthy();
  }
  await page.reload();
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'More views' }).click();
  await page.getByRole('button', { name: 'Connections flow', exact: true }).click();
  const origin = page.getByLabel('Recorded endpoints');
  await origin.selectOption('birthplace');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Search people in visualisations').fill('Manchester, United Kingdom');
  await page.keyboard.press('Escape');
  const flow = page.getByRole('region', { name: 'Recorded endpoint flows' });
  const grouping = flow.getByLabel('Residence grouping');
  await expect(grouping).toHaveValue('place');
  const london = flow.getByRole('button', { name: 'Manchester, United Kingdom → London, United Kingdom 1 person' });
  await london.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Selected group')).toContainText('Morgan Ellis');

  await grouping.focus();
  await page.keyboard.press('ArrowDown');
  await expect(grouping).toHaveValue('country');
  await expect(page.getByLabel('Selected group')).toBeHidden();
  await expect(origin).toHaveValue('birthplace');
  await expect(flow.getByRole('heading', { name: 'Residence country' })).toBeVisible();
  await expect(flow.locator('footer')).toContainText('1 unavailable');
  await expect(flow.locator('footer')).toContainText('1 with an unmapped residence');
  await expect(flow.getByRole('button', { name: 'Manchester, United Kingdom → Unmapped residences 1 person' })).toBeVisible();
  await flow.getByRole('button', { name: 'Manchester, United Kingdom → United Kingdom 2 people' }).click();
  await expect(page.getByLabel('Selected group').getByRole('button', { name: /^Inspect / })).toHaveCount(2);
  await expect(page.getByLabel('Selected group')).toContainText('Morgan Ellis');
  await page.screenshot({ path: info.outputPath('flow-by-country.png') });
  await grouping.selectOption('place');
  await expect(london).toBeVisible();
  await expect(page.getByLabel('Selected group')).toBeHidden();
});

test('switching identities purges private searches and rendered details before the new projection arrives', async ({
  page,
}) => {
  await page.getByLabel('Demo identity').selectOption('a-steward');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Search people in visualisations').fill('Sam Ocen');
  await page.keyboard.press('Escape');
  await page.getByLabel('Find a person').fill('Sam Ocen');
  await page.getByRole('button', { name: 'Inspect Sam Ocen p005' }).click();
  await page.getByRole('button', { name: 'More views' }).click();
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
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await expect(page.getByLabel('Search people in visualisations')).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Selected person')).toContainText('Private minor');
  await expect(page.locator('.visualisations')).not.toContainText('Sam Ocen');
});

test('inspected groups follow the current cohort and a compatible flow profile return', async ({ page }) => {
  await page.locator('.vis-chart').first().getByRole('button').first().click();
  await expect(page.locator('.vis-group')).toBeVisible();
  await page.getByText(/^Comparison groups ·/).click();
  await page
    .getByRole('group', { name: 'Filter group A' })
    .getByLabel('Search', { exact: true })
    .fill('p018');
  await expect(page.locator('.vis-group')).toHaveCount(0);
  await page.getByRole('button', { name: 'More views' }).click();
  await page.getByRole('button', { name: 'Connections flow', exact: true }).click();
  const choices = page.getByLabel('Inspect pair');
  const key = await choices.locator('option').nth(2).getAttribute('value');
  await choices.selectOption(key!);
  const group = page.getByRole('complementary', { name: 'Selected group' });
  const title = await group.getByRole('heading').innerText();
  await group
    .getByRole('button', { name: /Inspect / })
    .first()
    .click();
  await page.getByRole('button', { name: 'Open profile' }).click();
  await page.getByRole('button', { name: /Back to Visualisations/ }).click();
  await expect(choices).toHaveValue(key!);
  await page.getByRole('button', { name: 'Back to group' }).click();
  await expect(group.getByRole('heading')).toHaveText(title);
  await page.getByRole('combobox', { name: 'Recorded endpoints' }).selectOption('birthplace');
  await expect(group).toHaveCount(0);
});
