import { test, expect } from '@playwright/test';

test('keyboard hints, retry, success and replay', async ({ page }) => {
  await page.goto('/game/');
  const status = page.getByRole('status');
  const leaf = page.getByRole('button', { name: /leaf/i });
  const moon = page.getByRole('button', { name: /moon/i });
  const acorn = page.getByRole('button', { name: /acorn/i });
  const replay = page.getByRole('button', { name: /play again|reset|replay/i });
  const pattern = page.locator('#gate-pattern');
  await expect(pattern).toHaveAccessibleName('Leaf, Moon, Acorn, Leaf, Moon, blank.');
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toHaveText('');

  // Walk the actual tab order from the top of the page to the puzzle.
  const choices = leaf.or(moon).or(acorn);
  await expect(choices).toHaveCount(3);
  for (let n = 0; n < 15 && !(await leaf.evaluate(el => el.matches(':focus'))); n++) {
    await page.keyboard.press('Tab');
  }
  await expect(leaf).toBeFocused();
  await page.keyboard.press('Space');
  await expect(status).toHaveText(/moon/i);
  await page.keyboard.press('Tab');
  await expect(moon).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(acorn).toBeFocused();
  await expect(acorn).toBeEnabled();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText(/found the way in/i);
  await expect(pattern).toHaveAccessibleName('Leaf, Moon, Acorn, Leaf, Moon, Acorn.');
  await expect(page.locator('h1')).toBeInViewport();
  await expect(replay).toBeFocused();
  await page.keyboard.press('Space');
  await expect(status).toHaveText('');
  await expect(pattern).toHaveAccessibleName(/blank/);
  await expect(leaf).toBeFocused();
  await expect(leaf).toBeEnabled();
  await acorn.press('Space');
  await expect(replay).toBeVisible();
  await expect(page.locator('header .brand')).toBeVisible();
  const popup = page.waitForEvent('popup');
  await page.locator('header .brand').click();
  await expect(await popup).toHaveURL('/');
  await expect(page).toHaveURL('/game/');
  await expect(replay).toBeVisible();
});

test.describe('touch and reduced motion', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  test('feedback remains visible and the puzzle can be replayed', async ({ page }) => {
    await page.goto('/game/');
    const status = page.getByRole('status');
    const start = await status.innerText();
    for (const name of ['Leaf', 'Moon', 'Acorn']) {
      const button = page.getByRole('button', { name: new RegExp(name, 'i') });
      const rect = await button.boundingBox();
      expect(Math.min(rect!.width, rect!.height)).toBeGreaterThanOrEqual(44);
    }
    await page.getByRole('button', { name: /moon/i }).tap();
    await expect(status).toBeVisible();
    await expect(status).not.toHaveText(start);
    const hint = await status.innerText();
    await page.getByRole('button', { name: /acorn/i }).tap();
    await expect(status).not.toHaveText(hint);
    await expect(status).toBeVisible();
    await page.getByRole('button', { name: /play again|reset|replay/i }).tap();
    await expect(status).toHaveText(start);
  });
});
