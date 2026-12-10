# Guestra Academy project instructions

Read `PRODUCT.md`, `DESIGN.md`, and `Guestra_Academy_PRD_v2.1.md` before implementing. PRD §§14 and 24 define scope; §§32–36 define UX direction and acceptance. If existing repository rules or framework differ, inspect first and report conflicts rather than replacing them.

- Build V0 only unless explicitly requested otherwise. Retain existing assets, six modules, deterministic scoring and coherent shared state. Use placeholders for missing videos. Owner decision (Phase 5, supersedes earlier "honest demo labels"): never mention "demo", Google Drive, "local/in this browser" or "not AI" in the UI; keep honesty in substance (no fake numbers, "нет данных", citations, XP is not a qualification) — see docs/HANDOFF.md.
- Use Impeccable for intentional design and critique; apply DESIGN.md instead of inventing a new palette per screen. Avoid nested cards, generic dashboard templates, gratuitous gradients, fake stats and decorative UI.
- Implement one complete vertical slice before scaling the design. Start Home → L07 → S01 → E03 → Skills Passport; test other A–D flows afterward.
- Use Playwright to open the real app, interact, capture screenshots at 1440/1024/768/390 px (360 px additionally), inspect them, fix defects and repeat. Test keyboard, long Russian text, empty/error/locked states, console, and state coherence.
- Run independent web-design-guidelines review when installed. Do not claim QA or integration succeeded without evidence. Keep review findings and remaining limitations. Do not change business logic to make the UI prettier.
- Never expose private SOP or real personal data in screenshots/fixtures; no external actions or credentials during demo.
- Use project-local skill `guestra-ui-review` for the final pass if copied into the repo. Do not install dependencies or hooks without checking source and scope.

## Handoff between sessions and models (added by owner request)

- Start every session with `docs/HANDOFF.md`, then the latest `docs/handoff/PHASE-N.md`. The full PRD is `Guestra_Academy_PRD_v2.1.md` in the repo root; owner source files live in `docs/source/`.
- After each phase write `docs/handoff/PHASE-N.md`: what was done, evidence (commands, tests, screenshots), findings and lessons, what remains with exact files and next steps, and known limitations. Then update the status table in `docs/HANDOFF.md` and make a local commit. Development may continue in another model, so do not leave decisions only in chat or private memory.
