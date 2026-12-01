import { test, expect } from './visitor-fixtures';

test.describe('Visitor phone exploration', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('a first-time visitor finds Henry and follows a recorded parent into the tree', async ({ page }, info) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Start tour', exact: true }).tap();
    const find = page.getByRole('button', { name: 'Find yourself', exact: true });
    await expect(find).toBeInViewport();
    await expect(page.getByLabel('Layered community network')).toHaveAttribute('data-camera-settled', 'true');
    await page.getByRole('region', { name: 'Community network exploration' }).screenshot({ path: info.outputPath('phone-network.png') });
    await find.tap();
    const details = page.getByLabel('Selected person');
    await expect(details.getByRole('heading', { name: 'Henry Otim', exact: true })).toBeInViewport();
    const canvas = page.getByLabel('Layered community network');
    await expect(canvas).not.toHaveAttribute('data-zoom', '1.000');
    await page.screenshot({ path: info.outputPath('phone-network-details.png') });
    await details.getByRole('button', { name: 'David Ogena Parent' }).tap();
    const connection = details.getByRole('region', { name: 'How you’re related' });
    await expect(connection.getByText('Parent', { exact: true }).first()).toBeVisible();
    await expect(connection.getByRole('listitem')).toHaveText(['Henry Otim', 'ParentDavid Ogena']);
    await details.getByRole('button', { name: 'Finish tour' }).tap();
    await details.getByRole('button', { name: 'Show selected person in tree' }).tap();
    const selected = page.locator('.kin-record.active .kin-person');
    await expect(selected).toBeFocused();
    await expect(selected).toBeInViewport();
    await page.getByRole('button', { name: 'Centre on this person' }).tap();
    await expect(page.getByRole('heading', { name: 'Family of David Ogena' })).toBeVisible();
    await expect(connection.getByRole('listitem').first()).toHaveText('Henry Otim');
    await page.screenshot({ path: info.outputPath('phone-family-tree.png'), animations: 'disabled' });
    await details.getByRole('button', { name: 'Open profile', exact: true }).tap();
    await expect(page.getByRole('region', { name: 'How you’re related' })).toContainText('Henry Otim');
    await page.getByRole('button', { name: 'Back to Visualisations' }).tap();
    await expect(details).toContainText('David Ogena');
    await expect(connection.getByRole('listitem')).toHaveCount(2);
    await page.screenshot({ path: info.outputPath('phone-family-details.png') });
    await page.getByRole('button', { name: 'Menu', exact: true }).tap();
    await page.getByRole('button', { name: 'Replay tour' }).tap();
    await page.getByRole('button', { name: 'Leave tour' }).tap();
    await expect(page.getByLabel('Guided tour')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('button', { name: 'Start tour', exact: true })).toHaveCount(0);
  });

  test('all seven companion views can be reached and operated on a phone', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('/');
    await page.getByRole('button', { name: 'Skip for now' }).tap();
    await page.getByRole('button', { name: 'Menu', exact: true }).tap();
    await page.getByRole('button', { name: 'Visualisations', exact: true }).tap();
    const views = page.getByRole('combobox', { name: 'Visualisation view', exact: true });
    await expect(views).toHaveValue('Community network');
    for (const view of ['Comparisons', 'World map', 'Diaspora globe', 'Community galaxy', 'Constellations', 'Connections flow', 'Relationship matrix']) {
      await views.selectOption(view);
      await expect(page.getByRole('heading', { name: view, exact: true })).toBeVisible();
      if (view === 'Comparisons') await page.getByRole('button', { name: 'Business sectors', exact: true }).tap();
      if (view === 'World map') await page.getByLabel('Explore country').selectOption({ index: 1 });
      if (view === 'Diaspora globe') {
        await expect(page.locator('.atlas-map[data-atlas-ready="true"], .atlas-fallback')).toBeVisible();
        if (await page.locator('.atlas-fallback').count()) await page.getByRole('button', { name: 'Open World map' }).tap();
        else await page.getByLabel('Zoom in', { exact: true }).tap();
      }
      if (view === 'Community galaxy') {
        const about = page.getByLabel('About this arrangement');
        await expect(about.or(page.locator('.star-fallback button').first())).toBeVisible();
        if (await about.count()) await about.tap();
        else await page.locator('.star-fallback button').first().tap();
      }
      if (view === 'Constellations') await page.getByLabel('Add a group').selectOption({ index: 1 });
      if (view === 'Connections flow') await page.getByLabel('Residence grouping').selectOption('country');
      if (view === 'Relationship matrix') await page.getByLabel('Inspect connection p001 and p001', { exact: true }).tap();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), view).toBe(true);
    }
    expect(errors).toEqual([]);
  });
});

test('keyboard exploration follows the deep family and preserves Henry after recentering', async ({ page }, info) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip for now' }).press('Enter');
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('extended-family');
  await expect(page.locator('.overview-stats')).toContainText('5,000');
  await expect(page.getByRole('combobox', { name: 'Registry', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Switch to dark mode' }).press('Enter');
  await page.getByRole('button', { name: 'Replay tour' }).press('Enter');
  const find = page.getByRole('button', { name: 'Find yourself' });
  await expect(find).toBeFocused();
  await find.press('Enter');
  const panel = page.getByLabel('Selected person');
  await expect(panel).toBeFocused();
  await panel.getByRole('button', { name: 'Ruth Ageno Parent' }).press('Enter');
  const connection = panel.getByLabel('How you’re related');
  await expect(connection).toContainText('Ruth Ageno');
  await panel.getByRole('button', { name: 'Finish tour' }).press('Enter');
  await panel.getByRole('button', { name: 'Roger Owor Parent' }).press('Enter');
  await expect(connection).toContainText('Grandparent');
  const search = page.getByLabel('Find a person');
  await search.fill('p021');
  await page.getByRole('button', { name: /^Inspect .* p021$/ }).press('Enter');
  await expect(connection).toContainText('5× great-grandparent');
  await expect(connection.getByRole('listitem')).toHaveCount(8);
  await expect(page.getByRole('heading', { name: 'Family of Alex Oceng' })).toBeVisible();
  const child = page.locator('.kin-record:not(.active) .kin-person').first();
  await child.press('Enter');
  await expect(panel.getByRole('heading', { name: 'How you’re related' })).toBeVisible();
  await expect(connection.getByRole('listitem').first()).toHaveText('Henry Otim');
  await expect(page.locator('.kin-wires path.traced').first()).toBeVisible();
  await page.screenshot({ path: info.outputPath('desktop-dark-extended-branch.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Centre on this person' }).press('Enter');
  await expect(connection.getByRole('listitem').first()).toHaveText('Henry Otim');
  await search.fill('p4900');
  await page.getByRole('button', { name: 'Inspect Private minor p4900' }).press('Enter');
  await expect(connection.getByRole('listitem').last()).toContainText('Private minor');
  await search.fill('p017');
  await page.getByRole('button', { name: /^Inspect .* p017$/ }).press('Enter');
  await expect(connection).toContainText('No visible family path');
});
