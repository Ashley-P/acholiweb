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
  const origin = page.getByRole('heading', { name: 'Family of Henry Otim', exact: true });
  await expect(origin).toBeVisible();
  const scroll = page.locator('.kin-surface');
  await scroll.evaluate(el => { el.scrollLeft = 0; el.scrollTop = 0; });
  await page.getByRole('button', {name:'Reset view',exact:true}).click();
  await expect.poll(()=>scroll.evaluate(el=>el.scrollLeft > 0 && el.scrollTop > 0)).toBe(true);
  const expandFather = page.getByRole('button', {name:'Expand David Ogena p012',exact:true});
  // The branch can begin outside the scrollport. Measure from the actionable position.
  await expandFather.scrollIntoViewIfNeeded();
  const before = await expandFather.boundingBox();
  await expandFather.click();
  const after = await page.getByRole('button',{name:'Collapse David Ogena p012',exact:true}).boundingBox();
  expect(Math.abs(after!.x-before!.x)).toBeLessThan(4);
  expect(Math.abs(after!.y-before!.y)).toBeLessThan(4);
  const father = page.getByRole('button', { name: 'Inspect relative David Ogena p012', exact: true }).first();
  await father.click();
  await expect(origin).toBeVisible();
  const grandparent = page.getByRole('button', { name: 'Inspect relative Henry Omara p014', exact: true }).first();
  await grandparent.click();
  await expect(page.getByRole('button', { name: /Inspect relative Third generation fixture/ })).toBeVisible();
  await expect(page.locator('.kin-record.active')).toContainText('Henry Omara');
  await expect(page.locator('.kin-record.on-trail')).toHaveCount(3);
  await expect(page.locator('.kin-command p')).toContainText('Parent → parent');
  const collapseFather = page.getByRole('button',{name:'Collapse David Ogena p012',exact:true});
  await collapseFather.scrollIntoViewIfNeeded();
  const beforeCollapse = (await collapseFather.boundingBox())!;
  await collapseFather.click();
  const afterCollapse = (await expandFather.boundingBox())!;
  expect(Math.abs(afterCollapse.x - beforeCollapse.x)).toBeLessThan(4);
  expect(Math.abs(afterCollapse.y - beforeCollapse.y)).toBeLessThan(4);
  await expect(origin).toBeVisible();
  await expect(page.locator('.kin-record.active')).toContainText('David Ogena');
  await expect(page.getByLabel('Selected person')).toContainText('David Ogena');
  await page.getByRole('button',{name:'Expand David Ogena p012',exact:true}).click();
  await grandparent.click();
  await page.getByRole('button', {name:'Centre on this person'}).click();
  await expect(page.getByRole('heading',{name:'Family of Henry Omara'})).toBeVisible();
  await page.getByLabel('Find a person').fill('p001');
  await page.getByRole('button',{name:'Inspect Henry Otim p001'}).click();
  await expect(origin).toBeVisible();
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
  await page.getByRole('button',{name:'Fit tree',exact:true}).click();
  await expect.poll(()=>page.locator('.kin-surface').evaluate(el=>{
    const view=el.getBoundingClientRect();
    return [...el.querySelectorAll('.kin-record')].every(card=>{
      const rect=card.getBoundingClientRect();
      return rect.left>=view.left && rect.top>=view.top && rect.right<=view.right && rect.bottom<=view.bottom;
    });
  })).toBe(true);
  await expect(page.getByRole('complementary', { name: 'Selected person' })).toContainText('Rose Auma');
});

for (const arrangement of ['tree', 'radial']) {
  test(`desktop mouse pans and zooms ${arrangement} without selecting or expanding on release`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
    await page.getByRole('button', { name: 'More views' }).click();
    await page.getByRole('button', { name: 'Family explorer', exact: true }).click();
    await page.getByLabel('Family arrangement').selectOption(arrangement);
    const area = page.getByRole('group', {
      name: arrangement === 'tree' ? 'Recorded family branches' : 'Radial family diagram',
    });
    const active = area.locator('.kin-record.active');
    const position = () => area.evaluate(el => ({ x: el.scrollLeft, y: el.scrollTop }));
    const fit = page.getByRole('button', { name: 'Fit tree', exact: true });
    await fit.click();
    await active.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
    const activeCard = (await active.boundingBox())!;
    const pointer = { x: activeCard.x + activeCard.width * 0.3, y: activeCard.y + activeCard.height * 0.4 };
    await page.mouse.move(pointer.x, pointer.y);
    await page.mouse.wheel(0, -110);
    await expect.poll(async () => (await active.boundingBox())!.width).toBeGreaterThan(activeCard.width + 10);
    const enlarged = (await active.boundingBox())!;
    expect(Math.abs(enlarged.x + enlarged.width * 0.3 - pointer.x)).toBeLessThan(2);
    expect(Math.abs(enlarged.y + enlarged.height * 0.4 - pointer.y)).toBeLessThan(2);
    await page.mouse.wheel(0, 110);
    await expect.poll(async () => Math.abs((await active.boundingBox())!.width - activeCard.width)).toBeLessThan(1);
    await fit.click();
    const start = await position();
    const box = (await area.boundingBox())!;
    const background = { x: box.x + 8, y: box.y + 8 };
    expect(await page.evaluate(({ x, y }) => getComputedStyle(document.elementFromPoint(x, y)!).cursor,
      background)).toBe('grab');
    await page.mouse.move(background.x, background.y);
    await page.mouse.down();
    await page.mouse.move(background.x + 42, background.y + 37, { steps: 6 });
    await expect(area).toHaveClass(/is-panning/);
    await expect.poll(position).toEqual({ x: start.x - 42, y: start.y - 37 });
    await page.mouse.up();
    await expect(area).not.toHaveClass(/is-panning/);
    await expect(active).toContainText('Henry Otim');

    await fit.click();
    const father = area.getByRole('button', { name: /^(Inspect relative|Radial point) David Ogena p012/ });
    const expand = area.getByRole('button', { name: 'Expand David Ogena p012' });
    await father.scrollIntoViewIfNeeded();
    const card = (await father.boundingBox())!;
    const before = await position();
    await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2);
    await page.mouse.down();
    await page.mouse.move(card.x + card.width / 2 - 34, box.y + box.height + 14, { steps: 10 });
    await expect(area).toHaveClass(/is-panning/);
    const dragged = await position();
    expect(dragged.x).toBeGreaterThan(before.x);
    expect(dragged.y).toBeLessThan(before.y);
    await page.mouse.up();
    await expect(area).not.toHaveClass(/is-panning/);
    expect(await position()).toEqual(dragged);
    await expect(active).toContainText('Henry Otim');
    await expect(expand).toHaveAttribute('aria-expanded', 'false');

    await father.click();
    const collapse = area.getByRole('button', { name: 'Collapse David Ogena p012' });
    await expect(active).toContainText('David Ogena');
    await expect(collapse).toHaveAttribute('aria-expanded', 'true');
    await collapse.click();
    await expect(expand).toHaveAttribute('aria-expanded', 'false');
    await expect(active).toContainText('David Ogena');
  });
}

test('matrix explains direct links, missing disclosures and shared memberships', async ({ page }, testInfo) => {
  await page.setViewportSize({width:1366,height:768});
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
  const headers = page.locator('.pair-matrix thead th');
  const initial = await headers.allTextContents();
  await page.getByLabel('Cell meaning').selectOption('skills');
  await expect(pair('p002','p005')).toHaveAttribute('aria-pressed','true');
  expect(await headers.allTextContents()).toEqual(initial);
  await expect(detail).toContainText('Unavailable');
  await page.getByLabel('Cell meaning').selectOption('places');
  await pair('p001', 'p002').click();
  await expect(detail).toContainText('No shared recorded places');
  await page.getByLabel('Cell meaning').selectOption('businesses');
  await pair('p002', 'p008').click();
  await expect(detail).toContainText('No shared visible business');
  await page.getByRole('button', {name:'Group similar rows'}).click();
  await expect(pair('p002','p008')).toHaveAttribute('aria-pressed','true');
  await expect(detail).toContainText('No shared visible business');
  await pair('p001','p002').focus();
  await expect(page.locator('.pair-matrix th.crosshair')).toHaveCount(2);
});
