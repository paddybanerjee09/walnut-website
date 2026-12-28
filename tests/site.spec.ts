import { test, expect, type Locator, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const sections = [
  ['about-walnut', 'About Walnut'],
  ['our-mission', 'Our Mission'],
  ['meet-the-team', 'Meet the Team'],
  ['contact-us', 'Contact Us'],
] as const;

const people = [
  ['Summer Maloor', 'Co-Founder/Research', 'summer-maloor-5540b5371'],
  ['Laisha Soni', 'Co-Founder/Research', 'laisha-soni'],
  ['David Jedlovsky', 'Game Developer', 'david-jedlovsky-06943a357', 'David-Jed'],
  ['Paddy Banerjee', 'Game Developer', 'paddy-banerjee-266921412', 'paddybanerjee09'],
  ['Jahanvi Shah', 'Game Artist', 'jahanvi-shah-2995563a1'],
] as const;

async function checkSocials(page: Page) {
  const icons = page.locator('header .socials [role="img"]');
  await expect(icons).toHaveCount(4);
  for (const name of ['Instagram', 'TikTok', 'YouTube', 'Discord']) {
    const icon = icons.and(page.getByRole('img', { name: new RegExp(name, 'i') }));
    await expect(icon).toBeVisible();
    const interactive = 'a, button, [role="link"], [role="button"], [tabindex="0"]';
    expect(await icon.evaluate((el, selector) => !!(el.closest(selector) || el.querySelector(selector)), interactive)).toBe(false);
  }
}

async function openTab(link: Locator, keyboard = false) {
  const source = link.page();
  const original = source.url();
  const [tab] = await Promise.all([
    source.waitForEvent('popup'),
    keyboard ? link.press('Enter') : link.click(),
  ]);
  await tab.waitForLoadState();
  await expect(source).toHaveURL(original);
  expect(await tab.evaluate(() => window.opener === null)).toBe(true);
  return tab;
}

async function checkAnchor(page: Page, id: string) {
  await expect(page).toHaveURL('/#' + id);
  const heading = page.locator(`#${id} h2`);
  // Also check the top edge. A partially covered heading still intersects the viewport.
  await expect.poll(() => heading.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const nav = document.querySelector('header')!;
    const limit = /sticky|fixed/.test(getComputedStyle(nav).position) ? nav.getBoundingClientRect().bottom : 0;
    return rect.top >= limit - 1 && rect.bottom <= innerHeight + 1;
  })).toBe(true);
}

async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({
    id,
    failures: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }))).toEqual([]);
}

for (const route of ['/', '/game/']) {
  test(`${route} opens directly, refreshes and serves complete local assets`, async ({ page, baseURL }) => {
    const failures: string[] = [];
    page.on('pageerror', (error) => failures.push(error.message));
    page.on('console', (msg) => { if (msg.type() === 'error') failures.push(msg.text()); });
    page.on('requestfailed', (req) => failures.push(`${req.url()} ${req.failure()?.errorText}`));
    page.on('response', (res) => {
      if (res.status() >= 400 || new URL(res.url()).origin !== baseURL) {
        failures.push(`${res.status()} ${res.url()}`);
      }
    });
    expect((await page.goto(route))?.ok()).toBe(true);
    expect((await page.reload())?.ok()).toBe(true);
    await expect(page).toHaveURL(route);
    await expect(page).toHaveTitle(/Walnut/i);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/brand\/share\.png$/);
    await expect(page.locator('html')).toHaveAttribute('lang', /^en\b/i);
    await expect(page.locator('main h1')).toHaveText(route === '/' ? /Walnut/i : /Coming\s+soon…/);
    await expect(page.locator('main h1')).toHaveAccessibleName(route === '/' ? 'Walnut' : 'Coming soon…');
    const logo = page.locator('header .brand');
    await expect(logo).toHaveAttribute('href', '/');
    await expect(logo).toHaveAccessibleName(/Walnut/i);
    const links = page.locator('#main-nav a');
    await expect(links).toHaveText([...sections.map(([, label]) => label), 'Game']);
    expect(await links.evaluateAll((items) => items.map((el) => el.getAttribute('href'))))
      .toEqual([...sections.map(([id]) => '/#' + id), '/game/']);
    await checkSocials(page);
    const loaded = await page.evaluate(async () => {
      const favicon = new Image();
      favicon.src = document.querySelector<HTMLLinkElement>('link[rel~="icon"]')!.href;
      const images = [favicon, ...document.images];
      await Promise.all(images.map(async image => {
        image.loading = 'eager';
        await image.decode();
      }));
      return images.every(image => image.naturalWidth && image.naturalHeight);
    });
    expect(loaded).toBe(true);
    expect(failures).toEqual([]);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Skip to content' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
  });

  test(`${route} passes automated WCAG A and AA checks`, async ({ page }) => {
    await page.goto(route);
    await checkAccessibility(page);
  });
}

test('all destination links request isolated tabs, including profiles and email fallback', async ({ page }) => {
  for (const route of ['/', '/game/', '/404.html']) {
    await page.goto(route);
    const invalid = page.locator('a[href]:not([target="_blank"][rel~="noopener"][rel~="noreferrer"])');
    await expect(invalid).toHaveCount(0);
  }
});

test('the missing-page screen offers both routes on phones and desktop', async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto('/404.html');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back home' })).toHaveAttribute('href', '/');
    await expect(page.getByRole('link', { name: 'Game' })).toHaveAttribute('href', '/game/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('home sections and profile assignments match the supplied records', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('main h2')).toHaveText(sections.map(([, label]) => label));
  for (const [id, label] of sections) await expect(page.locator(`#${id} h2`)).toHaveText(label);
  await expect(page.locator('#about-walnut')).toContainText('the Flowboat Startup Incubator');
  const team = page.locator('#meet-the-team');
  await expect(team.locator('h3')).toHaveText(people.map(([name]) => name));
  await expect(team.getByRole('link')).toHaveCount(7);
  for (const [name, role, linkedin, github] of people) {
    const member = team.locator('li').filter({ has: page.getByRole('heading', { name, exact: true }) });
    await expect(member.getByText(role, { exact: true })).toBeVisible();
    await expect(member.getByText('To be done', { exact: true })).toBeVisible();
    await expect(member.locator('img')).toHaveAttribute('alt', new RegExp(name));
    await expect(member.locator('img')).toHaveAttribute('src', new RegExp('/portraits/' + name.split(' ')[0].toLowerCase()));
    await expect(member.getByRole('link', { name: `${name} on LinkedIn` }))
      .toHaveAttribute('href', `https://www.linkedin.com/in/${linkedin}/`);
    if (github) await expect(member.getByRole('link', { name: `${name} on GitHub` }))
      .toHaveAttribute('href', 'https://github.com/' + github);
  }
  const contact = page.locator('#contact-us');
  for (const field of ['Email', 'Phone']) await expect(contact.getByText(field, { exact: true })).toBeVisible();
  await expect(contact.getByRole('link', { name: 'team@playwalnut.com', exact: true }))
    .toHaveAttribute('href', 'mailto:team@playwalnut.com');
  await expect(contact.getByRole('link', { name: '226-868-8999', exact: true }))
    .toHaveAttribute('href', 'tel:+12268688999');
  await expect(contact.getByRole('form', { name: 'Write to us' })).toBeVisible();
});

for (const width of [1366, 390]) {
  test.describe(`navigation at ${width}px`, () => {
    // Set the context viewport so the newly opened tabs inherit it too.
    test.use({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
    test('links from either page open fresh tabs below the header', async ({ page }) => {
      const follow = async (source: Page, href: string) => {
        const menu = source.getByRole('button', { name: /menu/i });
        if (await menu.isVisible()) await menu.click();
        const tab = await openTab(source.locator(`#main-nav a[href="${href}"]`));
        if (width === 390) await expect(menu).toHaveAttribute('aria-expanded', 'false');
        return tab;
      };
      await page.goto('/');
      const game = await follow(page, '/game/');
      await expect(game).toHaveURL('/game/');
      await expect(game.locator('#main-nav a[href="/game/"]')).toHaveAttribute('aria-current', 'page');
      for (const source of [page, game]) {
        for (const [id] of sections) {
          const tab = await follow(source, '/#' + id);
          await checkAnchor(tab, id);
          await expect(tab.locator(`#main-nav a[href="/#${id}"]`)).toHaveAttribute('aria-current', 'location');
          await tab.close();
        }
      }
    });
  });
}

test('mobile menu returns keyboard focus after dismissal and opening a tab', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: /menu/i });
  await menu.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await checkSocials(page);
  const first = page.locator('#main-nav a').first();
  if (await menu.evaluate(el => el.matches(':focus'))) await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await checkAccessibility(page);
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Space');
  const tab = await openTab(first, true);
  await checkAnchor(tab, 'about-walnut');
  await tab.close();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
});

test.describe('progressive enhancement', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  test('game announcement and navigation work without scripts', async ({ page }) => {
    await page.goto('/game/');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toHaveAttribute('href', '#main');
    await skip.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
    await expect(page.locator('h1')).toHaveText(/Coming\s+soon…/);
    await page.locator('noscript summary').click();
    await expect(page.locator('noscript details')).toHaveAttribute('open', '');
    await expect(page.locator('noscript details')).toContainText('The acorn follows the moon!');
    const link = page.locator('#main-nav a[href="/#our-mission"]');
    await expect(link).toBeVisible();
    const home = await openTab(link);
    await checkAnchor(home, 'our-mission');
    await expect(home.locator('#meet-the-team img')).toHaveCount(5);
    await expect(home.locator('#contact-form')).toBeHidden();
    await expect(home.getByRole('link', { name: 'team@playwalnut.com' })).toBeVisible();
  });
});
