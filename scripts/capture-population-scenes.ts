// Run with node --import tsx scripts/capture-population-scenes.ts after npm run build.
// Optionally pass the exact integrated client build directory as the first argument.
import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium, expect, type Browser, type Page } from '@playwright/test';
import { startBrowserServer } from '../tests/helpers/browser-server.js';

const clientDirectory = resolve(process.argv[2] || 'dist');
const outputRoot = resolve('.scratch/scene-captures');
const views = [
  {
    name: 'globe',
    label: 'Rotatable 3D residence globe',
    enter: 'Visualisations',
    ready: '.atlas-map[data-atlas-ready="true"]',
  },
  {
    name: 'galaxy',
    label: 'Community galaxy, 3D person points',
    enter: 'Community galaxy',
    ready: 'canvas[data-person-count="5000"]',
  },
] as const;
const sizes = [
  { name: 'wide', width: 2556, height: 1276 },
  { name: 'laptop', width: 1366, height: 768 },
] as const;

async function settledAtlas(page: Page, subject: string) {
  const map = page.locator('.atlas-map');
  await expect(map).toHaveAttribute('data-settled-subject', subject, { timeout: 30000 });
  const frame = await map.evaluate((el) => ({
    subject: el.getAttribute('data-settled-subject'),
    renderedPlaces: Number(el.getAttribute('data-rendered-places')),
    settlementLabels: Number(el.getAttribute('data-rendered-settlements')),
    camera: el.getAttribute('data-camera'),
  }));
  assert(frame.subject === subject && frame.renderedPlaces > 0, 'Expected an idle map with residence marks');
  return frame;
}

async function visitLanding(page: Page, globe: boolean) {
  if (globe) {
    await page.getByRole('button', { name: 'Northern Uganda', exact: true }).click();
    await settledAtlas(page, 'Northern Uganda');
    await page.getByRole('button', { name: 'Atlas controls' }).click();
    await page.getByLabel('Inspect residence').selectOption('Gulu City, Uganda');
    await page.getByRole('button', { name: 'Atlas controls' }).click();
    await expect(page.locator('.scene-inspector h2')).toContainText('Gulu City');
    const frame = await settledAtlas(page, 'Gulu City, Uganda');
    assert(frame.settlementLabels > 0, 'Gulu City landing needs visible geographic context');
    return frame;
  } else {
    await page.getByLabel('Arrange by').selectOption('Recorded skills');
    await page.waitForTimeout(1400);
    const groups = page.getByLabel('Highlight group');
    const group = await groups
      .locator('option')
      .filter({ hasText: /Bookkeeping/ })
      .first()
      .getAttribute('value');
    assert(group, 'Population must contain a recorded Bookkeeping group.');
    await groups.selectOption(group);
    await expect(page.locator('.scene-inspector h2')).toContainText('Bookkeeping');
  }
}

async function capture(
  browser: Browser,
  origin: string,
  output: string,
  size: (typeof sizes)[number],
  scene: (typeof views)[number],
) {
  const base = join(output, size.name + '-' + scene.name);
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
  });
  const issues = new Set<string>();
  const localRequests = new Set<string>();
  try {
    await context.route(/^https?:/, (route) => {
      const url = new URL(route.request().url());
      if (url.origin === origin) {
        localRequests.add(url.pathname);
        return route.continue();
      }
      issues.add('External request ' + url.origin + url.pathname);
      return route.abort();
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => issues.add(error.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') issues.add(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400) issues.add(res.status() + ' ' + new URL(res.url()).pathname);
    });
    page.on('requestfailed', (req) => {
      const detail = req.failure()?.errorText;
      if (detail !== 'net::ERR_ABORTED') issues.add('Failed ' + req.url() + ' ' + detail);
    });
    await page.addInitScript(
      ({ label, enter, galaxy }) => {
        document.addEventListener(
          'click',
          (event) => {
            const b = (event.target as Element).closest('button');
            if (b && (b.getAttribute('aria-label') || b.textContent || '').trim().includes(enter))
              performance.mark('enter-scene');
          },
          true,
        );
        // Stop intercepting GPU submissions as soon as this scene draws. Timings
        // describe browser CPU submission, separately from populated-scene readiness.
        const prototype = WebGL2RenderingContext.prototype;
        const cleanups: (() => void)[] = [];
        for (const key of [
          'drawArrays',
          'drawElements',
          'drawArraysInstanced',
          'drawElementsInstanced',
        ] as const) {
          const original = prototype[key];
          const hook = new Proxy(original, {
            apply(target, context: WebGL2RenderingContext, args) {
              const result = Reflect.apply(target, context, args);
              if (
                context.canvas instanceof HTMLCanvasElement &&
                context.canvas.getAttribute('aria-label') === label
              ) {
                if (!performance.getEntriesByName('first-scene-draw').length)
                  performance.mark('first-scene-draw');
                if (galaxy && key === 'drawArrays' && args[0] === context.POINTS && args[2] === 5000)
                  performance.mark('population-points');
                if (!galaxy || performance.getEntriesByName('population-points').length)
                  cleanups.forEach((restore) => restore());
              }
              return result;
            },
          });
          Object.defineProperty(prototype, key, { value: hook, configurable: true, writable: true });
          cleanups.push(() =>
            Object.defineProperty(prototype, key, { value: original, configurable: true, writable: true }),
          );
        }
      },
      { label: scene.label, enter: scene.enter, galaxy: scene.name === 'galaxy' },
    );
    await page.goto(origin);
    if (scene.name === 'galaxy') {
      await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
      await expect(page.locator(views[0].ready)).toBeVisible({ timeout: 30000 });
    }
    await page.getByRole('button', { name: scene.enter, exact: true }).click();
    await expect(page.locator(scene.ready)).toBeVisible({ timeout: 30000 });
    await expect(page.locator('.scene-heading')).toContainText('5,000 eligible people');
    await expect(page.getByRole('button', { name: 'Pause motion' })).toBeVisible();
    const globeOverview = scene.name === 'globe' ? await settledAtlas(page, 'World overview') : undefined;
    const mappedCoverage = globeOverview ? await page.locator('.atlas-coverage').innerText() : undefined;
    if (!globeOverview)
      await page.waitForFunction(() => performance.getEntriesByName('population-points').length > 0);
    const metrics = await page.getByLabel(scene.label).evaluate(async (canvasElement) => {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      const ready = performance.now();
      const start = performance.getEntriesByName('enter-scene').at(-1)!.startTime;
      const draw = performance.getEntriesByName('first-scene-draw')[0].startTime;
      const canvas = canvasElement as HTMLCanvasElement;
      const bounds = canvas.getBoundingClientRect();
      const rail = document.querySelector('.rail')!.getBoundingClientRect();
      const bar = document.querySelector('.identity-bar')!.getBoundingClientRect();
      const gl = canvas.getContext('webgl2')!;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        firstDrawSubmissionMs: Math.round(draw - start),
        observedPopulatedScenePlusTwoFramesMs: Math.round(ready - start),
        cssWidth: bounds.width,
        cssHeight: bounds.height,
        canvasWidth: canvas.width,
        canvasHeight: canvas.height,
        uncoveredPixels: {
          left: bounds.left - rail.right,
          top: bounds.top - bar.bottom,
          right: innerWidth - bounds.right,
          bottom: innerHeight - bounds.bottom,
        },
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        glError: gl.getError(),
      };
    });
    if (Object.values(metrics.uncoveredPixels).some((n) => Math.abs(n) > 2))
      issues.add('Canvas misses available viewport bounds');
    if (metrics.glError !== 0) issues.add('WebGL error ' + metrics.glError);
    if (scene.name === 'globe') {
      const title = await page.locator('.scene-heading').boundingBox();
      const navigation = await page.locator('.atlas-navigate').boundingBox();
      if (
        title &&
        navigation &&
        title.x < navigation.x + navigation.width &&
        navigation.x < title.x + title.width &&
        title.y < navigation.y + navigation.height &&
        navigation.y < title.y + title.height
      ) {
        issues.add('Atlas navigation overlaps the title or eligibility count');
      }
    }
    await page.screenshot({ path: base + '-overview.png' });
    await page.screencast.start({
      path: base + '.webm',
      size: { width: size.width, height: size.height },
      fps: 20,
    });
    let globeLanding;
    try {
      await page.waitForTimeout(1200);
      globeLanding = await visitLanding(page, scene.name === 'globe');
      await page.waitForTimeout(2200);
      await page.screenshot({ path: base + '-landing.png' });
    } finally {
      await page.screencast.stop();
    }
    const report = {
      scene: scene.name,
      viewport: size,
      ...metrics,
      globeOverview,
      globeLanding,
      mappedCoverage,
      localRequestPaths: localRequests.size,
      issues: [...issues],
    };
    await writeFile(base + '.json', JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report));
    return issues.size === 0;
  } catch (error) {
    console.error(scene.name, size.name, 'capture failed', [...issues]);
    const page = context.pages()[0];
    if (page && !page.isClosed()) {
      await page.screenshot({ path: base + '-failure.png' });
      console.error(
        await page.evaluate(() => ({
          marks: performance.getEntriesByType('mark').map((p) => p.name),
          canvases: [...document.querySelectorAll('canvas')].map((c) => c.getAttribute('aria-label')),
        })),
      );
    }
    throw error;
  } finally {
    await context.close();
  }
}

await access(join(clientDirectory, 'index.html'));
await mkdir(outputRoot, { recursive: true });
const output = await mkdtemp(join(outputRoot, 'population-'));
console.log('Capture directory', output);
const server = await startBrowserServer({ clientDirectory });
try {
  const selection = await (await fetch(server.origin + '/api/registries')).json();
  const response = await fetch(server.origin + '/api/registries/select', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-actor-id': 'a-review',
      'x-registry-id': selection.activeId,
      'x-registry-epoch': selection.epoch,
    },
    body: JSON.stringify({ id: 'population' }),
  });
  assert(response.ok, 'Could not select isolated Population registry.');
  const browser = await chromium.launch({ headless: true });
  try {
    for (const size of sizes)
      for (const scene of views) {
        if (!(await capture(browser, server.origin, output, size, scene))) process.exitCode = 1;
      }
  } finally {
    await browser.close();
  }
} finally {
  await server.stop();
}
