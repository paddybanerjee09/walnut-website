import { expect, test, type Page } from '@playwright/test';
import { viewports } from './viewports.mjs';

async function checkWidth(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const layout = await page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    const cropped = [...document.querySelectorAll('main h1, main h2, main h3, main button, main p')]
      .filter(el => {
        const box = el.getBoundingClientRect();
        return box.width > 1 && (box.left < -1 || box.right > width + 1);
      })
      .map(el => el.textContent?.trim() || el.getAttribute('aria-label'));
    return { cropped, overflow: document.documentElement.scrollWidth - width };
  });
  expect(layout).toEqual({ cropped: [], overflow: 0 });
}

for (const viewport of viewports) {
  test(`both routes fit at ${viewport.width} × ${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    for (const route of ['/', '/game/']) {
      await page.goto(route);
      await checkWidth(page);
    }
  });
}

test.describe('200% reflow', () => {
  // At 200% zoom a 1366 × 768 window has half the CSS width and height.
  test.use({ viewport: { width: 683, height: 384 }, deviceScaleFactor: 2 });
  test('text and controls fit and the final navigation item remains reachable', async ({ page }) => {
    await page.goto('/');
    await checkWidth(page);
    const menu = page.getByRole('button', { name: /menu/i });
    if (await menu.isVisible()) await menu.click();
    const popup = page.waitForEvent('popup');
    await page.locator('#main-nav a[href="/game/"]').click();
    const game = await popup;
    await expect(game).toHaveURL('/game/');
    await checkWidth(game);
    await game.getByRole('button', { name: /acorn/i }).click();
    await expect(game.getByRole('button', { name: /play again|reset|replay/i })).toBeVisible();
  });
});

test('supplied fonts load and paint visible text', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  // Keep the personal-use demo in memory for a private, opt-in local type proof.
  if (process.env.WALNUT_TYPE_PROOF === '1') {
    await page.route('**/private-type-proof.otf', route => route.fulfill({
      path: 'assets/fonts/Penelope.otf', contentType: 'font/otf',
    }));
    await page.addStyleTag({ content: `
      @font-face { font-family: Penelope; src: url("/private-type-proof.otf") format("opentype"); }
      :root { --penelope: Penelope, Caligo, sans-serif; }
    ` });
    await page.evaluate(() => document.fonts.load('24px Penelope').then(() => undefined));
    await page.screenshot({ path: '.qa/private-type-proof.png' });
  }
  // Query the fonts Chromium actually used to paint glyphs, including any fallback.
  const session = await page.context().newCDPSession(page);
  await session.send('DOM.enable');
  await session.send('CSS.enable');
  const { root } = await session.send('DOM.getDocument');
  const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'body *' });
  const faces = [
    ['Roman', /RomanSD/i],
    ['Caligo', /Caligo/i],
  ] as const;
  const proof = process.env.WALNUT_TYPE_PROOF === '1';
  const expected = proof ? [...faces, ['Penelope', /NCLGasdrifo/i] as const] : faces;
  for (const [name, postscript] of expected) {
    const sample = await page.evaluate(family => {
      const loaded = [...document.fonts].some(font => font.family.includes(family) && font.status === 'loaded');
      const index = [...document.querySelectorAll('body *')].findIndex(el => {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        return style.fontFamily.split(',')[0].includes(family) &&
          style.visibility === 'visible' && rect.width > 1 && rect.bottom > 0 &&
          [...el.childNodes].some(node => node.nodeType === Node.TEXT_NODE && /[a-z]/i.test(node.textContent || ''));
      });
      return { loaded, index };
    }, name);
    expect(sample.loaded, name).toBe(true);
    expect(sample.index, name).toBeGreaterThanOrEqual(0);
    const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId: nodeIds[sample.index] });
    expect(fonts.some(font =>
      font.isCustomFont && postscript.test(font.postScriptName) && font.glyphCount > 0
    ), `${name} sample rendered with ${fonts.map(f => f.postScriptName)}`).toBe(true);
  }
});
