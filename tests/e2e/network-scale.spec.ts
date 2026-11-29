import { writeFileSync } from 'node:fs';
import { test, expect, type Page } from './fixtures';

function measureFrames(page: Page, timings: Record<string, number>) {
  return async function measure(key: string, action: () => Promise<void>) {
    const start = performance.now();
    await action();
    await page.evaluate(
      () => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    );
    timings[key] = Math.round(performance.now() - start);
  };
}

test('Population draws five thousand galaxy points and permits inspection of the last record', async ({
  page,
}, testInfo) => {
  const timings: Record<string, number> = {};
  const measure = measureFrames(page, timings);
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('population');
  await expect(page.locator('.overview-stats > div').filter({ hasText: 'People in the registry' })).toContainText(
    '5,000',
  );
  const snapshotResponse = page.waitForResponse((r) => r.url().endsWith('/api/visualisations') && r.ok());
  await measure('loadGlobeAndSnapshot', async () => {
    await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
    await expect(page.getByText('5,000 eligible people', { exact: true })).toBeVisible();
  });
  const response = await snapshotResponse;
  const snapshot = await response.json();
  const canvas = page.getByLabel('Community galaxy, 3D person points');
  await measure('galaxyFirstDraw', async () => {
    await page.getByRole('button', { name: 'Community galaxy', exact: true }).click();
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute('data-person-count', '5000');
  });
  async function pixels() {
    return canvas.evaluate((el) => {
      const gl = (el as HTMLCanvasElement).getContext('webgl2')!;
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
  await page.waitForTimeout(950); // The arrangement interpolates over 850 ms.
  const arranged = await pixels();
  expect(arranged.hash).not.toBe(initial.hash);
  await measure('cameraInputToFrame', async () => {
    await page.getByRole('button', { name: 'Orbit right', exact: true }).click();
  });
  const rotated = await pixels();
  expect(rotated.hash).not.toBe(arranged.hash);
  const renderer = await canvas.evaluate((el) => {
    const gl = (el as HTMLCanvasElement).getContext('webgl2')!,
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
  await page.locator('.scene-workspace').screenshot({ path: testInfo.outputPath('galaxy-population.png') });
  const finalId = snapshot.people.find((p: { id: string }) => p.id === 'p5000').id;
  await measure('searchAndInspectLastRecord', async () => {
    await page.getByLabel('Find a person').fill(finalId);
    await page.getByRole('button', { name: new RegExp('^Inspect .* ' + finalId + '$') }).click();
    await expect(page.getByRole('complementary', { name: 'Selected person' })).toContainText(finalId);
    await expect(canvas).toHaveAttribute('data-person-count', '5000');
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

test('Population network and constellations show all eligible people on a laptop', async ({
  page,
}, testInfo) => {
  const timings: Record<string, number> = {};
  const measure = measureFrames(page, timings);
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Registry', exact: true }).selectOption('population');
  await expect(page.locator('.overview-stats > div').filter({ hasText: 'People in the registry' })).toContainText(
    '5,000',
  );
  await page.getByRole('button', { name: 'Visualisations', exact: true }).click();
  for (const [label, mark] of [
    ['Community network', 'Layered community network'],
    ['Constellations', 'Constellation of people and group anchors'],
  ]) {
    await page.getByRole('button', { name: 'More views' }).click();
    await measure(label, async () => {
      await page.getByRole('button', { name: label, exact: true }).click();
      await expect(page.getByLabel(mark)).toHaveAttribute('data-person-count', '5000');
    });
    await page.screenshot({
      path: testInfo.outputPath(
        label === 'Constellations' ? 'constellations-population.png' : 'network-population.png',
      ),
    });
    if (label === 'Community network') {
      await measure('networkFindLastRecord', async () => {
        await page.getByLabel('Find a person').fill('p5000');
        await page.getByRole('button', { name: /^Inspect .* p5000$/ }).click();
        await expect(page.getByLabel('Selected person')).toContainText('p5000');
        await expect(page.getByLabel(mark)).not.toHaveAttribute('data-zoom', '1.000');
      });
      await page.getByRole('button', { name: 'Close person details' }).click();
    }
  }

  writeFileSync(
    testInfo.outputPath('network-and-constellation-timings.json'),
    JSON.stringify(
      {
        people: 5000,
        viewport: await page.viewportSize(),
        timings,
        conditions:
          'Headless Chromium, 2D canvas and SVG, isolated local Population, default reviewer. Input to populated mark count plus two browser frames.',
      },
      null,
      2,
    ),
  );
});
