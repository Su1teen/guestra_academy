---
name: guestra-ui-review
description: Review implemented Guestra Academy UI against its product scope, Opus-inspired design system, responsive behavior, functional scenarios, and honest demo requirements. Use after implementing or changing any Guestra screen or user flow.
---

# Guestra UI review

Read PRODUCT.md, DESIGN.md and PRD §§14, 24, 32–36. Identify the target route, role, intended next action, and relevant states. Do not expand V0 scope.

1. Run the app using its documented local command; use available Playwright/browser tools to open the target screen. If unavailable, state that visual review could not be performed.
2. Capture and inspect real screenshots at desktop and mobile widths; include 1440, 1024, 768 and 390 px in final flow review. Check long Russian labels, viewport overflow, visual hierarchy, token consistency, meaningful image use, keyboard and accessible names.
3. Exercise actual controls with fixture data. Check relevant empty, locked, error, pending and success states; verify that changes persist and appear in dependent views. Never fake assessment results or AI responses.
4. Flag design issues: generic nested cards, gratuitous icons/pills, gradients, inconsistent spacing/typography, too many primary CTAs, fake graphs or needless navigation. Use Impeccable critique/audit and Vercel guidelines if available; do not blindly apply conflicting aesthetic defaults.
5. Report P0 blockers, P1 significant UX/functional problems, P2 improvements, P3 polish, each with route, screenshot or reproduction, expected behavior and proposed fix. Fix only within requested scope; rerun affected flow and capture after screenshots.
6. Return verified states, screenshots paths, tests run and unresolved limitations. A successful build alone is not visual QA.
