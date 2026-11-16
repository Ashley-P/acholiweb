import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium, expect, type Page } from '@playwright/test';
import { startBrowserServer } from '../tests/helpers/browser-server.js';

const sizes = [
  { name: 'laptop', width: 1366, height: 768 },
  { name: 'wide', width: 2556, height: 1276 },
];
const outputRoot = resolve('.scratch/scene-captures');
const scenes = ['Comparisons', 'World map', 'Family explorer', 'Community network', 'Constellations',
  'Connections flow', 'Relationship matrix'] as const;
type Scene = (typeof scenes)[number];

async function twoFrames(page: Page) {
  await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

async function selectPerson(page: Page, id: string) {
  await page.getByLabel('Find a person').fill(id);
  await page.getByRole('button', { name: new RegExp('^Inspect .* ' + id + '$') }).click();
  await expect(page.getByLabel('Selected person')).toContainText(id);
}

// Each locator identifies populated scene content after the shared shell is visible.
const ready: Record<Scene, string> = {
  Comparisons: '.comparison-pair button:not(:disabled)',
  'World map': '.geo-world [aria-label^="Map group"]',
  'Family explorer': '.kin-record .kin-person',
  'Community network': 'canvas[data-person-count="5000"]',
  Constellations: '.constellation-anchor',
  'Connections flow': '.flow-ribbon',
  'Relationship matrix': 'button[aria-label^="Inspect connection"]',
};

async function explore(page: Page, scene: Scene) {
  switch (scene) {
    case 'Comparisons':
      await page.getByRole('button', { name: 'Recorded skills', exact: true }).click();
      await page.getByRole('combobox', { name: 'Measure', exact: true }).selectOption('count');
      await page.locator('.comparison-pair button:enabled').first().click();
      break;
    case 'World map':
      await page.getByRole('button', { name: 'Northern Uganda', exact: true }).click();
      await page.getByLabel('Inspect reference place').selectOption('Gulu City, Uganda');
      await expect(page.locator('.geo-region-svg .geo-district.chosen')).toBeVisible();
      break;
    case 'Family explorer':
      await page.getByRole('button', { name: /Inspect relative .* p012$/ }).first().click();
      await page.waitForTimeout(650);
      await page.getByRole('button', { name: /Inspect relative .* p014$/ }).first().click();
      await expect(page.locator('.kin-record.on-trail').first()).toBeVisible();
      break;
    case 'Community network':
      await selectPerson(page, 'p001');
      await expect.poll(async () => Number(await page.locator('canvas[aria-label="Layered community network"]').getAttribute('data-zoom'))).toBeGreaterThan(1.5);
      await page.waitForTimeout(850);
      const relative = page.getByRole('button', {name:/^Follow /}).first();
      await relative.click();
      break;
    case 'Constellations':
      await page.getByLabel('Arrange by').selectOption('Recorded skills');
      await page.getByLabel('Add a group').selectOption('value:Nursing');
      await page.waitForTimeout(500);
      await page.getByLabel('Add a group').selectOption('value:Tailoring');
      await page.waitForTimeout(550);
      await page.getByLabel('Only shared members').check();
      break;
    case 'Connections flow':
      await page.getByRole('button',{name:'Trace residence London, United Kingdom',exact:true}).click();
      const pair = page.getByLabel('Inspect pair');
      const london = await pair.locator('option').filter({hasText:'London, United Kingdom'}).first().getAttribute('value');
      assert(london);
      await pair.selectOption(london);
      await expect(page.getByLabel('Selected group')).toBeVisible();
      break;
    case 'Relationship matrix':
      await page.getByRole('button', { name: 'Inspect connection p001 and p002', exact: true }).click();
      await page.waitForTimeout(450);
      await page.getByLabel('Cell meaning').selectOption('skills');
      break;
  }
}

await mkdir(outputRoot, { recursive: true });
const folder = await mkdtemp(join(outputRoot, 'seven-'));
console.log('Capture directory', folder);
const server = await startBrowserServer({clientDirectory: resolve('dist')});
try {
  const selection = await (await fetch(server.origin + '/api/registries')).json();
  const switched = await fetch(server.origin + '/api/registries/select', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-actor-id': 'a-review',
      'x-registry-id': selection.activeId, 'x-registry-epoch': selection.epoch },
    body: JSON.stringify({ id: 'population' }),
  });
  assert(switched.ok);
  const browser = await chromium.launch({headless: true});
  try {
    for (const size of sizes) {
      for (const scene of scenes) {
        if (process.argv.length > 2 && !process.argv.slice(2).includes(scene)) continue;
        const context = await browser.newContext({viewport: {width: size.width, height: size.height}, reducedMotion:'no-preference'});
        const page = await context.newPage();
        const issues: string[] = [];
        const prefix = join(folder, size.name + '-' + scene.toLowerCase().replaceAll(' ', '-'));
        page.on('pageerror', e => issues.push(e.message));
        await context.route(/^https?:/, route => {
          if (new URL(route.request().url()).origin === server.origin) return route.continue();
          issues.push(route.request().url());
          return route.abort();
        });
        try {
          await page.goto(server.origin);
          await page.getByRole('button', {name:'Visualisations',exact:true}).click();
          await page.getByRole('button', {name:'More views',exact:true}).click();
          const start = performance.now();
          await page.getByRole('button', {name:scene,exact:true}).click();
          await expect(page.locator(ready[scene]).first()).toBeVisible({timeout:15000});
          await twoFrames(page);
          const populatedMs = Math.round(performance.now() - start);
          await expect(page.locator('.scene-heading')).toContainText('5,000 eligible people');
          const dimensions = await page.locator('.scene-bay').evaluate(el => {
            const r = el.getBoundingClientRect();
            return {x:r.left,y:r.top,width:r.width,height:r.height,
              overflow: document.documentElement.scrollWidth - innerWidth,
              bottomGap:innerHeight-r.bottom, rightGap:innerWidth-r.right};
          });
          assert(dimensions.width > 0 && dimensions.height > 0 && dimensions.overflow <= 1 &&
            Math.abs(dimensions.bottomGap) <= 1 && Math.abs(dimensions.rightGap) <= 1, JSON.stringify(dimensions));
          await page.waitForTimeout(650);
          await page.screenshot({path:prefix+'-overview.png'});
          if (size.name === 'laptop') await page.screencast.start({path:prefix+'.webm',fps:20,size:{width:size.width,height:size.height}});
          let journeyMs = 0;
          try {
            await page.waitForTimeout(380);
            const before = performance.now();
            await explore(page,scene);
            await twoFrames(page);
            journeyMs = Math.round(performance.now()-before);
            await page.waitForTimeout(1100);
            await page.screenshot({path:prefix+'-detail.png'});
          } finally { if (size.name === 'laptop') await page.screencast.stop(); }
          const report = {scene,size,people:5000,populatedMs,journeyMs,dimensions,issues};
          await writeFile(prefix+'.json',JSON.stringify(report,null,2));
          console.log(JSON.stringify(report));
          assert.deepEqual(issues,[]);
        } catch (error) {
          console.error(scene,size.name,error);
          await page.screenshot({path:prefix+'-error.png'}).catch(()=>{});
          process.exitCode=1;
        } finally { await context.close(); }
      }
    }
  } finally { await browser.close(); }
} finally { await server.stop(); }
