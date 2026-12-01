import { test, expect } from './visitor-fixtures';
import { startBrowserServer } from '../helpers/browser-server';

test('phone menu, tour choice, theme and scrollable place charts stay usable', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: 'light' });
  try {
    const page = await context.newPage();
    await page.goto('/');
    const welcome = page.getByRole('dialog', { name: 'Welcome to GoAcholi256' });
    await expect(welcome).toBeInViewport();
    await page.screenshot({ path: info.outputPath('welcome-phone.png') });
    await welcome.getByRole('button', { name: 'Skip for now' }).tap();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Explore people & families' })).toBeVisible();
    await expect(welcome).toBeHidden();
    await expect(page.getByRole('heading', { name: /Registry tools|Ready-made review scenarios/ })).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Demo identity' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Menu', exact: true }).tap();
    const counter = page.locator('.demo-counter');
    await expect(counter).toHaveText(/12,864 views Demo data/);
    await expect(counter.locator('xpath=following-sibling::*[1]')).toHaveText('What’s New');
    await expect(page.getByRole('button', { name: 'Replay tour' })).toBeVisible();
    await page.getByRole('button', { name: 'Send feedback' }).tap();
    const feedback = page.getByRole('dialog', { name: 'Send feedback' });
    await expect(feedback).toContainText('feedback address is pending');
    await expect(feedback.getByRole('button', { name: 'Open email draft' })).toBeDisabled();
    await feedback.getByRole('button', { name: 'Close dialog' }).tap();
    await page.getByRole('button', { name: 'Close menu' }).tap();
    await page.getByRole('button', { name: 'Switch to dark mode' }).tap();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('population');
    await expect(page.locator('.overview-stats')).toContainText('5,000');
    await expect(page.getByRole('combobox', { name: 'Registry', exact: true })).toBeEnabled();
    await page.screenshot({ path: info.outputPath('overview-dark-phone.png') });
    const lists = page.locator('.place-charts ul');
    await expect(lists).toHaveCount(2);
    const cdp = await context.newCDPSession(page);
    // Dispatch a measured finger drag with a brief hold before lift-off.
    async function swipeUp(x: number, y: number) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (const distance of [15, 30, 45, 60, 75]) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - distance }] });
        await new Promise(done => setTimeout(done, 70));
      }
      await new Promise(done => setTimeout(done, 180));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    for (const [index, title] of ['Current residence', 'Ancestral / home area'].entries()) {
      const list = lists.nth(index);
      await list.evaluate(el => el.scrollIntoView({ block: 'center' }));
      expect(await list.evaluate(el => el.scrollHeight - el.clientHeight)).toBeGreaterThan(5);
      const box = (await list.boundingBox())!;
      await swipeUp(box.x + box.width / 2, box.y + box.height * .75);
      await expect.poll(() => list.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
      await expect(list.locator('..').getByRole('heading')).toBeInViewport();
      // The margin remains available to move the outer document past either list.
      const pageTop = await page.evaluate(() => window.scrollY);
      await swipeUp(8, box.y + box.height * .75);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(pageTop);
      const last = list.getByRole('button').last();
      await last.tap();
      await expect(page.locator('.active-facet')).toContainText(title);
      await expect(page.locator('.person-card').first()).toBeVisible();
      if (index === 0) {
        await page.getByRole('button', { name: 'Menu', exact: true }).tap();
        await page.getByRole('button', { name: 'Overview', exact: true }).tap();
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  } finally { await context.close(); }
});

test('configured feedback opens a draft for the test inbox and encodes its contents', async ({ page }) => {
  const server = await startBrowserServer({ publicDemo: true, feedbackAddress: 'demo-feedback@example.test' });
  try {
    await page.goto(server.origin);
    await page.getByRole('button', { name: 'Skip for now' }).click();
    await page.getByRole('button', { name: 'Send feedback' }).click();
    const dialog = page.getByRole('dialog', { name: 'Send feedback' });
    await expect(dialog.getByText('demo-feedback@example.test', { exact: true })).toBeVisible();
    await dialog.getByRole('textbox').fill('Family tour & mobile\nSecond line');
    const draft = dialog.getByRole('link', { name: 'Open email draft' });
    const href = new URL((await draft.getAttribute('href'))!);
    expect(href.protocol).toBe('mailto:');
    expect(href.pathname).toBe('demo-feedback@example.test');
    expect(href.searchParams.get('subject')).toBe('GoAcholi256 demo feedback');
    expect(href.searchParams.get('body')).toBe('Family tour & mobile\nSecond line');
  } finally { await server.stop(); }
});

test('one idle polling tab expires while another visitor continues with their edits', async ({ browser, request }) => {
  const server = await startBrowserServer({ publicDemo: true });
  const idle = await browser.newContext({ baseURL: server.origin });
  const active = await browser.newContext({ baseURL: server.origin });
  try {
    const first = await idle.newPage(), second = await active.newPage();
    for (const page of [first, second]) {
      await page.goto('/');
      await page.getByRole('button', { name: 'Skip for now' }).click();
      await page.getByRole('button', { name: 'Turn demo subscription off' }).click();
      await expect(page.getByRole('button', { name: 'Turn demo subscription on' })).toBeVisible();
    }
    const advance = async (days: number) => {
      const response = await request.post(server.origin + '/__test/advance-clock', { data: { days } });
      expect(response.ok()).toBeTruthy();
    };
    await advance(6);
    await first.waitForResponse(response => response.url().endsWith('/api/registries?poll=1') && response.status() === 200);
    // Stay on a static article and interact while its passive poll is in flight.
    await second.getByRole('link', { name: 'History', exact: true }).click();
    await expect(second.getByRole('heading', { name: 'Who are the Acholi?' })).toBeVisible();
    await second.clock.setFixedTime(new Date(Date.now() + 60000));
    let releasePoll!: () => void;
    const release = new Promise<void>(done => { releasePoll = done; });
    let pollStarted!: () => void;
    const started = new Promise<void>(done => { pollStarted = done; });
    await second.route('**/api/registries?poll=1', async route => {
      pollStarted(); await release; await route.continue();
    }, { times: 1 });
    await started;
    const foreground = second.waitForResponse(response => response.url().endsWith('/api/registries') && response.ok());
    await second.keyboard.press('PageDown');
    releasePoll();
    await foreground;
    await advance(1);
    const expired = first.getByRole('dialog', { name: 'Your demo has expired' });
    await expect(expired).toBeVisible();
    await expired.getByRole('button', { name: 'Continue demo' }).click();
    await expect(first.getByRole('button', { name: 'Turn demo subscription off' })).toBeVisible();
    await second.reload();
    await expect(second.getByRole('button', { name: 'Turn demo subscription on' })).toBeVisible();
    await expect(second.getByRole('dialog')).toHaveCount(0);
  } finally { await idle.close(); await active.close(); await server.stop(); }
});

test('two fresh tabs acquire one visitor and keep their selection in sync', async ({ context, page }) => {
  const other = await context.newPage();
  await Promise.all([page.goto('/'), other.goto('/')]);
  await Promise.all([page, other].map(tab => expect(tab.getByRole('button', { name: 'Skip for now' })).toBeVisible()));
  for (const tab of [page, other]) await tab.getByRole('button', { name: 'Skip for now' }).click();
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('extended-family');
  for (const tab of [page, other]) {
    await expect(tab.getByRole('combobox', { name: 'Registry', exact: true })).toHaveValue('extended-family');
    await expect(tab.locator('.overview-stats')).toContainText('5,000');
  }
});
