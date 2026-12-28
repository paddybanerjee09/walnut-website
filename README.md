# Walnut

The illustrated home of a children’s educational RPG in development. The home page introduces the curriculum and team. At [the forest gate](src/pages/game.astro) visitors can try a short pattern puzzle.

Follow the [Cloudflare Pages launch checklist](walnut-website-vault/architecture/launch-20261228-1445-01.md) for the production build, Porkbun domain, Resend secret and verification.

## Run locally

Use Node 24.18.0 and npm. The site is built with Astro, strict TypeScript and Tailwind via Vite.

```sh
npm ci
npm run dev
```

## Verify the production site

```sh
npm run check
npm run build
npm run test:contact
npx playwright install chromium
npm run test:e2e
npm run preview -- --host 127.0.0.1 --port 4321
```

Open [Home](http://127.0.0.1:4321/) or [Game](http://127.0.0.1:4321/game/). The browser suite starts a preview automatically if needed. Run `npm run test:capture` in another terminal with preview running for local screenshots in `.qa/`. On Windows, use `npm.cmd` and `npx.cmd` in PowerShell.

## Enable the contact form

The form at [Contact Us](http://127.0.0.1:4321/#contact-us) sends to `team@playwalnut.com`. The visitor's address goes in Reply-To. Without a key, the form keeps the draft and offers to open the visitor's email app.

1. For a local server, create or edit `.env.local` in the repository root. Paste a [Resend sending key](https://resend.com/api-keys) for `playwalnut.com` immediately after `RESEND_API_KEY=`. Keep this file private. Both `npm run dev` and `npm run preview` use it. Submitting with a valid key sends a real email.
2. For Cloudflare Pages, open **Workers & Pages → your project → Settings → Variables and Secrets → Add**. Set `RESEND_API_KEY` for Production, select **Encrypt**, save, then deploy the repository including `functions/`. The [Cloudflare secret](https://developers.cloudflare.com/pages/functions/bindings/#secrets) stays on the server. Leave public preview deployments unconfigured unless they should send real emails.
3. Test the deployed form with a message you intend to send. Confirm that it arrives in the team inbox and Reply addresses the visitor.

The [contact form notes](walnut-website-vault/features/contact-form.md) describe routing, validation and failure handling.

## Edit content

- [Team](src/data/team.ts) contains biographies, portraits, roles and verified profile links.
- [Contact](src/data/contact.ts) contains the four social destinations, email and phone. Empty entries stay inert.
- [Project map](walnut-website-vault/INDEX.md) links to behaviour, art direction, asset preparation and Cloudflare Pages settings.

Production assets are checked in. No original attachments are needed to build. See [credits and restrictions](ATTRIBUTION.md).
