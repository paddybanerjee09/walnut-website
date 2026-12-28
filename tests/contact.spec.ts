import { expect, test, type Locator, type Route } from '@playwright/test';

const draft = {
  email: 'family+walnut@example.org',
  subject: 'Puzzles & clues',
  body: 'Can we try puzzle #2? Thanks!',
};

async function fillDraft(form: Locator) {
  await form.getByLabel('Your email').fill(draft.email);
  await form.getByLabel('Subject').fill(draft.subject);
  await form.getByRole('textbox', { name: 'Message' }).fill(draft.body);
}

test.beforeEach(async ({ page }) => {
  // Keep even an unexpected submission local.
  await page.route('**/api/**', route => route.abort());
  await page.goto('/#contact-us');
});

test('requires a valid email, subject and message before sending', async ({ page }) => {
  const form = page.locator('#contact-form');
  const send = form.getByRole('button', { name: 'Send message' });
  await send.click();
  await expect(form.locator(':required:invalid')).toHaveCount(3);
  await fillDraft(form);
  const email = form.getByLabel('Your email');
  await email.fill('invalid-address');
  await send.click();
  await expect(email).toBeFocused();
  await expect(form.locator(':invalid')).toHaveCount(1);
  await email.fill(draft.email);
  await form.getByLabel('Subject').fill('   ');
  await send.click();
  await expect(form.getByLabel('Subject')).toBeFocused();
});

test('disables duplicate submission until the server accepts the message', async ({ page }) => {
  const pending = Promise.withResolvers<Route>();
  await page.route('**/api/contact/', route => pending.resolve(route));
  const form = page.locator('#contact-us #contact-form');
  await fillDraft(form);
  await form.getByRole('button', { name: 'Send message' }).click();
  await expect(form.getByRole('button', { name: 'Sending…' })).toBeDisabled();
  const route = await pending.promise;
  expect(route.request().method()).toBe('POST');
  expect(route.request().postDataJSON()).toEqual({ ...draft, website: '' });
  await route.fulfill({ json: { ok: true } });
  await expect(page.locator('#contact-us').getByRole('status')).toContainText('Message sent');
  await expect(form.getByRole('button', { name: 'Send message' })).toBeEnabled();
  await expect(form.getByLabel('Message')).toHaveValue('');
});

test('preserves the draft and offers a prefilled email when sending fails on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.route('**/api/contact/', route => route.fulfill({ status: 503, json: { ok: false } }));
  const form = page.locator('#contact-form');
  await fillDraft(form);
  const send = form.getByRole('button', { name: 'Send message' });
  await send.click();
  const fallback = page.getByRole('link', { name: 'Open in email app' });
  await expect(fallback).toBeVisible();
  await expect(send).toBeEnabled();
  await expect(form.getByLabel('Your email')).toHaveValue(draft.email);
  await expect(form.getByLabel('Subject')).toHaveValue(draft.subject);
  await expect(form.getByRole('textbox', { name: 'Message' })).toHaveValue(draft.body);
  const link = new URL((await fallback.getAttribute('href'))!);
  expect(link.protocol + link.pathname).toBe('mailto:team@playwalnut.com');
  expect(link.searchParams.get('subject')).toContain(draft.subject);
  expect(link.searchParams.get('body')).toContain(draft.body);
  expect(await form.evaluate(el => {
    const box = el.getBoundingClientRect();
    return el.scrollWidth <= el.clientWidth && box.left >= 0 && box.right <= innerWidth;
  })).toBe(true);
});
