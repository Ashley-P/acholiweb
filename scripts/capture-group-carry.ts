import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium, expect, type Page } from '@playwright/test';
import { startBrowserServer } from '../tests/helpers/browser-server.js';
import type { RegistrySelection } from '../src/shared/registry-contracts.js';

const viewports = [
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'wide', width: 2556, height: 1276 },
];
const root = resolve('.scratch/scene-captures');
await mkdir(root, { recursive: true });
const folder = await mkdtemp(join(root, 'group-carry-'));
console.log('Capture directory', folder);

async function open(page: Page, view: string) {
  await page.getByRole('button', { name: 'More views' }).click();
  await page.getByRole('button', { name: view, exact: true }).click();
}

async function twoFrames(page: Page) {
  await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

const server = await startBrowserServer({ clientDirectory: resolve('dist') });
try {
  const selection: RegistrySelection = await (await fetch(server.origin + '/api/registries')).json();
  const switched = await fetch(server.origin + '/api/registries/select', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-actor-id': 'a-review', 'x-registry-id': selection.activeId,
      'x-registry-epoch': selection.epoch },
    body: JSON.stringify({ id: 'population' }),
  });
  assert(switched.ok);
  const browser = await chromium.launch({ headless: true });
  try {
    for (const { name, width, height } of viewports) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue;
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'no-preference' });
      const page = await context.newPage();
      const prefix = join(folder, name);
      const issues: string[] = [];
      page.on('pageerror', error => issues.push(error.message));
      await context.route(/^https?:/, route => {
        if (new URL(route.request().url()).origin === server.origin) return route.continue();
        issues.push('Unexpected outbound request ' + route.request().url());
        return route.abort();
      });
      const drawing = page.getByLabel('Layered community network');
      const person = page.getByLabel('Selected person');
      const carried = page.getByRole('group', { name: 'Carried group' });
      const measurements: Record<string, number> = {};
      let observedTravelFrames = 0;
      const overview = async (members: number) => {
        await expect(drawing).toHaveAttribute('data-person-count', String(members));
        await expect(drawing).toHaveAttribute('data-zoom', '1.000');
        await expect(drawing).toHaveAttribute('data-camera-settled', 'true');
      };
      async function measure(label: string, action: () => Promise<void>) {
        const started = performance.now();
        await action();
        await twoFrames(page);
        measurements[label] = Math.round(performance.now() - started);
      }
      async function screenshot(label: string) {
        await page.screenshot({ path: prefix + '-' + label + '.png' });
      }
      async function networkJourney(save: boolean) {
        const finder = page.getByLabel('Find a person');
        await finder.fill('p001');
        const select = page.getByRole('button', { name: /^Inspect .* p001$/ });
        await select.waitFor();
        await measure('selectAndSettleMs', async () => {
          await select.click();
          const frames = await page.evaluate<{ total: number; outside: number }>(`new Promise((done) => {
            const canvas = document.querySelector('canvas[aria-label="Layered community network"]');
            let total = 0, outside = 0;
            const deadline = performance.now() + 5000;
            function sample() {
              if (canvas.getAttribute('data-camera-settled') === 'true' || performance.now() > deadline) {
                done({ total, outside });
                return;
              }
              total++;
              if (canvas.getAttribute('data-selected-in-frame') !== 'true') outside++;
              requestAnimationFrame(sample);
            }
            sample();
          })`);
          assert(frames.total > 2 && frames.outside === 0, JSON.stringify(frames));
          observedTravelFrames = frames.total;
          await expect(person).toContainText('p001');
          await expect(drawing).not.toHaveAttribute('data-zoom', '1.000');
          await expect(drawing).toHaveAttribute('data-camera-settled', 'true');
        });
        if (save) await screenshot('neighbourhood');
        const previous = await person.locator('h2').innerText();
        await measure('followAndSettleMs', async () => {
          await person.getByRole('button', { name: /^Follow .* · Parent \/ child$/ }).first().click();
          await expect(person.locator('h2')).not.toHaveText(previous);
          await expect(drawing).toHaveAttribute('data-camera-settled', 'true');
        });
        if (save) await screenshot('follow');
        await measure('returnAndSettleMs', async () => {
          await page.getByRole('button', { name: 'Return to overview' }).click();
          await overview(5000);
        });
        if (save) await screenshot('overview-inspector');
        await page.getByRole('button', { name: 'Close person details' }).click();
      }
      try {
        await page.goto(server.origin);
        await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
        await page.getByRole('button', { name: 'More views' }).click();
        await measure('openAndDrawMs', async () => {
          await page.getByRole('button', { name: 'Community network', exact: true }).click();
          await overview(5000);
        });
        await screenshot('overview');
        await networkJourney(true);
        const rendering = await drawing.evaluate(el => {
          const area = el.closest('.scene-bay')!.getBoundingClientRect();
          return { width: area.width, height: area.height, rightGap: innerWidth - area.right,
            bottomGap: innerHeight - area.bottom, pageOverflow: document.documentElement.scrollWidth - innerWidth,
            dpr: devicePixelRatio };
        });
        assert(rendering.width > 0 && rendering.height > 0 && rendering.pageOverflow <= 1 &&
          Math.abs(rendering.bottomGap) <= 1 && Math.abs(rendering.rightGap) <= 1, JSON.stringify(rendering));

        if (name === 'laptop') {
          await page.screencast.start({ path: prefix + '-network-travel.webm', fps: 24, size: { width, height } });
          try {
            await page.waitForTimeout(750);
            const finder = page.getByLabel('Find a person');
            await finder.fill('p001');
            await page.waitForTimeout(650);
            await page.getByRole('button', { name: /^Inspect .* p001$/ }).click();
            await page.waitForTimeout(1850);
            await person.getByRole('button', { name: /^Follow .* · Parent \/ child$/ }).first().click();
            await page.waitForTimeout(1900);
            await page.getByRole('button', { name: 'Return to overview' }).click();
            await page.waitForTimeout(1400);
            await overview(5000);
            await page.getByRole('button', { name: 'Close person details' }).click();
          } finally { await page.screencast.stop(); }
        }

        await open(page, 'Comparisons');
        await page.getByRole('button', { name: 'Recorded skills', exact: true }).click();
        const skill = page.locator(
          '.comparison-pair button[aria-label^="Group A,"]:enabled' +
          ':not([aria-label^="Group A, No skills recorded,"]):not([aria-label^="Group A, Unavailable,"])',
        ).first();
        await skill.click();
        const selected = page.getByLabel('Selected group');
        const count = await selected.locator('p').first().innerText();
        const members = Number(count.split(' ')[0].replaceAll(',', ''));
        assert(members >= 100, 'Expected at least 100 contributors, observed ' + count);
        async function carry(action: string) {
          await selected.getByText('Explore these people in…').click();
          await selected.getByLabel('Destination view').selectOption('Community network');
          await selected.getByRole('button', { name: action }).click();
        }
        await measure('carryHighlightMs', async () => {
          await carry('Highlight these people');
          await overview(5000);
          await expect(drawing).toHaveAttribute('data-highlighted-count', String(members));
        });
        await screenshot('highlight');
        await carried.getByRole('button', { name: 'Inspect carried group' }).click();
        await measure('carryOnlyMs', async () => {
          await carry('Show only these people');
          await overview(members);
        });
        await screenshot('only');
        await carried.getByRole('button', { name: 'Clear group' }).click();
        await overview(5000);
        assert.deepEqual(issues, []);
        const report = { name, width, height, browser: browser.version(), node: process.version,
          eligible: 5000, carried: members, observedTravelFrames, rendering, measurements, issues };
        await writeFile(prefix + '.json', JSON.stringify(report, null, 2));
        console.log(JSON.stringify(report));
      } catch (error) {
        console.error(name, error);
        await screenshot('error').catch(() => {});
        process.exitCode = 1;
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
} finally { await server.stop(); }
