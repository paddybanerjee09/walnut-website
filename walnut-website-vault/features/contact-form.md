# Contact form

The home page keeps [direct email and phone links](people-20261228-0409-01.md) usable without JavaScript. On wide screens, the mailbox illustration and links sit beside a letter with three labelled fields. Smaller views stack the letter under the links to leave room for typing. At 320px, each contact value sits below its label so the address stays together.

## Delivery

`src/components/ContactForm.astro` sends JSON to `POST /api/contact/`. The trailing slash matches the Astro dev server. The same handler in `functions/api/contact.js` runs through Vite middleware locally and Cloudflare Pages Functions in production. `public/_routes.json` keeps the other routes static. A static-only host cannot deliver submissions.

The handler accepts a reply email, a subject up to 150 characters and a message up to 5,000 characters. It checks the request origin, size, input format and a hidden honeypot. Resend gets a plain text message from `website@playwalnut.com` to the fixed address `team@playwalnut.com`. Update the handler and its tests alongside the public contact data if that destination changes. The visitor's email is the reply address. The site has no message database.

Only Resend acceptance clears the form. Failures preserve the fields and offer a prefilled email draft. Keep the server key private and follow the [setup instructions](../../README.md#enable-the-contact-form). Consider rate limiting the form path in Cloudflare before public launch to protect the sending quota.

## Verification

Run `npm run test:contact` for the server checks and `npm run test:e2e` after a build for the browser checks. Both simulate delivery. Review the contact section with and without scripts, including a rejected submission. A real message requires an enabled sending key.
