import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { viewports } from './viewports.mjs';

const baseURL = `http://127.0.0.1:${process.env.WALNUT_PORT || 4321}`;
await mkdir('.qa', { recursive: true });
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });

try {
  for (const viewport of viewports) {
    const { width } = viewport;
    const page = await browser.newPage({ baseURL, viewport });
    const capture = async (name, fullPage = false) => {
      await page.screenshot({ path: `.qa/${name}.png`, fullPage, animations: 'disabled' });
    };
    const load = async route => {
      await page.goto(route);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map(img => {
          img.loading = 'eager';
          return img.decode();
        }));
      });
    };
    await load('/');
    await capture(`home-${width}`, true);
    if (width === 390 || width === 1440) {
      await capture(`hero-${width}`);
      // Clip the document without scrolling a tall roster behind the sticky header.
      const clip = await page.locator('#meet-the-team').boundingBox();
      if (!clip) throw new Error('Missing team section');
      await page.screenshot({ path: `.qa/team-${width}.png`, fullPage: true, clip, animations: 'disabled' });
      await load('/');
      if (width === 390) {
        await page.getByRole('button', { name: /menu/i }).press('Enter');
        await capture('menu-390');
      } else {
        await page.keyboard.press('Tab');
        await page.locator('#main-nav a').first().focus();
        await capture('focus-1440');
      }
    }
    await load('/game/');
    await capture(`game-${width}`, true);
    if (width === 390 || width === 1440) {
      await page.getByRole('button', { name: /leaf/i }).press('Space');
      await capture(`game-${width}-hint`, true);
      await page.getByRole('button', { name: /acorn/i }).press('Enter');
      await page.getByRole('button', { name: /play again|reset|replay/i }).waitFor();
      await capture(`game-${width}-success`, true);
    }
    await page.close();
    console.log(`Saved ${width}px captures in .qa/`);
  }
} finally {
  await browser.close();
}
