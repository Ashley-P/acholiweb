import { writeFileSync } from 'node:fs';
import { test, expect } from './fixtures';

test('Population draws five thousand galaxy points and permits inspection of the last record', async ({
  page,
}, testInfo) => {
  const timings: Record<string, number> = {};
  async function measure(key: string, action: () => Promise<void>) {
    const start = performance.now();
    await action();
    await page.evaluate(
      () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    );
    timings[key] = Math.round(performance.now() - start);
  }
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('population');
  await expect(page.locator('.stat-card').filter({ hasText: 'PEOPLE IN THE REGISTRY' })).toContainText('5,000');
  const snapshotResponse = page.waitForResponse((r) => r.url().endsWith('/api/visualisations') && r.ok());
  await measure('loadComparisonsAndSnapshot', async () => {
    await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
    await expect(page.getByText('5,000 eligible people', { exact: true })).toBeVisible();
  });
  const response = await snapshotResponse;
  const snapshot = await response.json();
  const canvas = page.getByLabel('Community galaxy, 3D person points');
  await measure('galaxyFirstDraw', async () => {
    await page.getByRole('button', { name: 'Community galaxy', exact: true }).click();
    await expect(canvas).toBeVisible();
    await expect(page.getByText('5,000 of 5,000 people', { exact: true })).toBeVisible();
  });
  async function pixels() {
    return canvas.evaluate((el) => {
      const gl = (el as HTMLCanvasElement).getContext('webgl')!;
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight,
        rgba = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      let bright = 0,
        hash = 0;
      for (let i = 0; i < rgba.length; i += 4)
        if (rgba[i] + rgba[i + 1] + rgba[i + 2] > 75) {
          bright++;
          hash = (hash + i * rgba[i + 1]) >>> 0;
        }
      return { bright, hash };
    });
  }
  const initial = await pixels();
  expect(initial.bright).toBeGreaterThan(50);
  await measure('changeArrangementInputToFrame', async () => {
    await page.getByLabel('Arrange by').selectOption('Current residence');
  });
  await page.waitForTimeout(780); // Allow the specified 740 ms visual transition to finish before image comparison.
  const arranged = await pixels();
  expect(arranged.hash).not.toBe(initial.hash);
  await measure('cameraInputToFrame', async () => {
    await page.getByRole('button', { name: 'Orbit right', exact: true }).click();
  });
  const rotated = await pixels();
  expect(rotated.hash).not.toBe(arranged.hash);
  const renderer = await canvas.evaluate((el) => {
    const gl = (el as HTMLCanvasElement).getContext('webgl')!,
      info = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      renderer: gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER),
      version: gl.getParameter(gl.VERSION),
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      userAgent: navigator.userAgent,
      devicePixelRatio,
    };
  });
  await page.locator('.net-module').screenshot({ path: testInfo.outputPath('galaxy-population.png') });
  for (const [label, mark] of [
    ['Community network', 'Layered community network'],
    ['Constellations', 'Constellation of people and group anchors'],
  ]) {
    await measure(label, async () => {
      await page.getByRole('button', { name: label, exact: true }).click();
      await expect(page.getByLabel(mark)).toBeVisible();
    });
    await expect(page.getByText('48 of 5,000 people', { exact: true })).toBeVisible();
    await measure(label + 'NextPage', async () => {
      await page.getByRole('button', { name: 'Next marks', exact: true }).click();
      await expect(page.getByText('People 49–96 of 5,000')).toBeVisible();
    });
    await page
      .locator('.net-module')
      .screenshot({
        path: testInfo.outputPath(
          label === 'Constellations' ? 'constellations-population.png' : 'network-population.png',
        ),
      });
  }
  await page.getByRole('button', { name: 'Community galaxy', exact: true }).click();
  const finalId = snapshot.people.find((p: { id: string }) => p.id === 'p5000').id;
  await measure('searchAndInspectLastRecord', async () => {
    await page.getByLabel('Search people in visualisations').fill(finalId);
    await page.getByRole('button', { name: new RegExp('^Inspect .* ' + finalId + '$') }).click();
    await expect(page.getByRole('complementary', { name: 'Selected person' })).toContainText(finalId);
    await expect(page.getByText('1 of 1 people', { exact: true })).toBeVisible();
  });
  writeFileSync(
    testInfo.outputPath('network-performance.json'),
    JSON.stringify(
      {
        people: snapshot.people.length,
        bytes: (await response.body()).length,
        conditions:
          'Headless Chromium, isolated local Population, default Henry actor, one observation per action. Playwright action through two animation frames; arrangement completion assessed separately.',
        renderer,
        timings,
        pixels: { initial, arranged, rotated },
      },
      null,
      2,
    ),
  );
});
