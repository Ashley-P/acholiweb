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
    const tree = page.getByRole('group', { name: 'Recorded family branches' });
    const surface = (await tree.boundingBox())!;
    const beforeSwipe = await tree.evaluate(el => el.scrollTop);
    const cdp = await page.context().newCDPSession(page);
    const x = surface.x + 18, y = surface.y + surface.height - 22;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (const distance of [18, 36, 54, 72]) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - distance }] });
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
    }
    // Hold at the end before lifting so the swipe scrolls without a fling.
    await page.evaluate(() => new Promise<void>(resolve => setTimeout(resolve, 150)));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => tree.evaluate(el => el.scrollTop)).toBeGreaterThan(beforeSwipe + 15);
    const centre = { x: surface.x + surface.width / 2, y: surface.y + surface.height / 2 };
    const touchPair = (distance: number) => [
      { id: 1, x: centre.x - distance, y: centre.y },
      { id: 2, x: centre.x + distance, y: centre.y },
    ];
    async function pinch(distances: number[]) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: touchPair(distances[0]) });
      for (const distance of distances.slice(1)) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: touchPair(distance) });
        await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())));
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    const pageScale = await page.evaluate(() => visualViewport?.scale);
    const cardWidth = async () => (await selected.boundingBox())!.width;
    const initialWidth = await cardWidth();
    await pinch([42, 52, 62, 72]);
    await expect.poll(cardWidth).toBeGreaterThan(initialWidth + 15);
    const zoomedWidth = await cardWidth();
    await pinch([72, 62, 52, 42]);
    await expect.poll(cardWidth).toBeLessThan(zoomedWidth - 15);
    expect(await page.evaluate(() => visualViewport?.scale)).toBe(pageScale);
    await cdp.detach();
    await expect(selected).toHaveAccessibleName(/David Ogena/);
    await expect(tree).not.toHaveClass(/is-panning/);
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

test('one Alex card connects both recorded parents in the Scenario family', async ({ page }, info) => {
  await page.setViewportSize({ width: 1720, height: 1000 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  await page.getByRole('button', { name: 'More views' }).click();
  await page.getByRole('button', { name: 'Family explorer', exact: true }).click();
  const tree = page.getByRole('group', { name: 'Recorded family branches' });
  await expect(page.getByRole('heading', { name: 'Family of Henry Otim' })).toBeVisible();
  await expect(tree.locator('.kin-wires g[data-link="parent-child"][data-to="p016"]')).toHaveCount(2);
  await tree.getByRole('button', { name: 'Expand Peter Ojok p010' }).click();
  await tree.getByRole('button', { name: 'Expand Alex Otyeno p016' }).click();
  const alex = tree.getByRole('button', { name: 'Inspect relative Alex Otyeno p016' });
  await expect(alex).toHaveCount(1);
  await expect(tree.getByRole('button', { name: 'Inspect relative Peter Ojok p010' })).toHaveCount(1);
  await expect(tree.getByRole('button', { name: 'Collapse Alex Otyeno p016' })).toHaveAttribute('aria-expanded', 'true');
  await expect(tree.getByRole('button', { name: 'Collapse Peter Ojok p010' })).toHaveAttribute('aria-expanded', 'true');
  const wire = (from: string, to: string, type: string) =>
    tree.locator(`.kin-wires g[data-from="${from}"][data-to="${to}"][data-link="${type}"]`);
  await expect(tree.locator('.kin-wires g[data-link="parent-child"][data-to="p016"]')).toHaveCount(2);
  await expect(wire('p001', 'p016', 'parent-child')).toHaveCount(1);
  await expect(wire('p010', 'p016', 'parent-child')).toHaveCount(1);
  await expect(wire('p001', 'p012', 'parent-child')).toHaveCount(1);
  await expect(wire('p001', 'p013', 'parent-child')).toHaveCount(1);
  await expect(wire('p001', 'p009', 'current-spouse')).toHaveCount(1);
  await expect(wire('p001', 'p011', 'current-spouse')).toHaveCount(1);
  await expect(wire('p001', 'p010', 'past-spouse').locator('path').last()).toHaveCSS('stroke-dasharray', '6px, 4px');
  await alex.click();
  await expect(alex).toHaveAttribute('aria-pressed', 'true');
  const connection = page.getByRole('region', { name: 'How you’re related' });
  await expect(connection.getByRole('listitem')).toHaveText(['Henry Otim', 'ChildAlex Otyeno']);
  const paper = page.getByRole('region', { name: 'Family explorer diagram' });
  await page.getByRole('button', { name: 'Fit tree' }).click();
  await paper.screenshot({ path: info.outputPath('scenario-generations-light.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await paper.screenshot({ path: info.outputPath('scenario-generations-dark.png'), animations: 'disabled' });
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
  const repeat = page.locator('.kin-record.reference').first();
  await expect(repeat).toContainText('Repeat');
  const original = (await repeat.getAttribute('data-reference-to'))!;
  const originalCard = page.locator(`.kin-record[data-branch="${original}"]`);
  await expect(originalCard.locator('strong')).toHaveText((await repeat.locator('strong').textContent())!);
  const inspectorName = await panel.locator('h2').first().textContent();
  const active = page.locator('.kin-record.active');
  const branch = active.locator('.kin-branch-action');
  await branch.scrollIntoViewIfNeeded();
  const measureCard = () => active.boundingBox().then(box => box!);
  const openPosition = await measureCard();
  await branch.press('Enter');
  await expect(branch).toHaveAttribute('aria-expanded', 'false');
  await expect(repeat).toHaveCount(0);
  const closedPosition = await measureCard();
  expect(Math.abs(closedPosition.x - openPosition.x)).toBeLessThan(4);
  expect(Math.abs(closedPosition.y - openPosition.y)).toBeLessThan(4);
  await branch.press('Enter');
  await expect(branch).toHaveAttribute('aria-expanded', 'true');
  await expect(repeat).toContainText('Repeat');
  const zoomIn = page.getByRole('button', { name: 'Zoom in family tree' });
  const zoomOut = page.getByRole('button', { name: 'Zoom out family tree' });
  await zoomIn.press('Enter');
  expect((await measureCard()).width).toBeGreaterThan(openPosition.width);
  await zoomOut.press('Enter');
  expect((await measureCard()).width).toBeCloseTo(openPosition.width, 0);
  await page.screenshot({ path: info.outputPath('desktop-dark-extended-branch.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Switch to light mode' }).press('Enter');
  await page.screenshot({ path: info.outputPath('desktop-light-extended-branch.png'), animations: 'disabled' });
  await page.getByRole('button', { name: 'Fit tree' }).press('Enter');
  expect((await measureCard()).width).toBeLessThan(openPosition.width);
  await page.screenshot({ path: info.outputPath('desktop-extended-fit.png'), animations: 'disabled' });
  await panel.getByRole('button', { name: 'Open profile', exact: true }).press('Enter');
  await expect(page.getByRole('region', { name: 'How you’re related' })).toContainText('Henry Otim');
  await page.getByRole('button', { name: 'Back to Visualisations' }).press('Enter');
  await expect(panel.locator('h2').first()).toHaveText(inspectorName!);
  await expect(connection.getByRole('listitem').first()).toHaveText('Henry Otim');
  await page.getByRole('button', { name: 'Centre on this person' }).press('Enter');
  await expect(connection.getByRole('listitem').first()).toHaveText('Henry Otim');
  await search.fill('p4900');
  await page.getByRole('button', { name: 'Inspect Private minor p4900' }).press('Enter');
  await expect(connection.getByRole('listitem').last()).toContainText('Private minor');
  await search.fill('p017');
  await page.getByRole('button', { name: /^Inspect .* p017$/ }).press('Enter');
  await expect(connection).toContainText('No visible family path');
});
