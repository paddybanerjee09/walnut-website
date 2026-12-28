# Walnut

The illustrated home of a children’s educational RPG in development. The home page introduces the curriculum and team. At [the forest gate](src/pages/game.astro) visitors can try a short pattern puzzle.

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
npx playwright install chromium
npm run test:e2e
npm run preview -- --host 127.0.0.1 --port 4321
```

Open [Home](http://127.0.0.1:4321/) or [Game](http://127.0.0.1:4321/game/). The browser suite starts a preview automatically if needed. Run `npm run test:capture` in another terminal with preview running for local screenshots in `.qa/`. On Windows, use `npm.cmd` and `npx.cmd` in PowerShell.

## Edit content

- [Team](src/data/team.ts) contains biographies, portraits, roles and verified profile links.
- [Contact](src/data/contact.ts) contains the four social destinations, email and phone. Empty entries stay inert.
- [Project map](walnut-website-vault/INDEX.md) links to behaviour, art direction, asset preparation and Cloudflare Pages settings.

Production assets are checked in. No original attachments are needed to build. See [credits and restrictions](ATTRIBUTION.md).
