---
title: Website delivery
updated: 2026-12-28T15:30:00-05:00
status: idle
tags: [delivery]
routes: ["/", "/game/", "/404.html"]
---
# Idle

The [team](features/people-20261228-0409-01.md) starts with Summer and Laisha. [Links](features/navigation-20261228-0404-01.md) open in new tabs. The production build, type checks, 25 browser tests and 3 contact tests passed. Portraits were visually checked at 390, 768 and 1440 pixels.

Cloudflare Pages deploys main to walnut-website-c4n.pages.dev and www.playwalnut.com. The [launch checklist](architecture/launch-20261228-1445-01.md) includes the separate Porkbun redirect for playwalnut.com and the production checks.

The local Resend key was deliberately left unset. The repository contains no credentials. Local acceptance tests do not establish that a hosting account is connected or that mail has been delivered.

Future work when supplied includes approved biographies, social destinations and any licensed decorative webfont. See the [project map](INDEX.md) for the relevant notes.
