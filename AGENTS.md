# Agent instructions

Read `docs/plan.md` and the assigned spec in `docs/tasks/` before editing.
Claim the task in its status section. Stay within its file scope and preserve
other agents' work. Missing specs or changes outside scope require operator input.

Use feature branches from current dev, Conventional Commits in English, and
separate PRs into dev. Never commit application code directly to main/dev, merge
your own PR, or review your own PR. An operator or the other agent reviews it.
Do not deploy. Shared configuration changes need explicit task scope.

Before PR: format, lint, typecheck, unit tests, build, and relevant e2e tests.
UI changes need desktop/mobile screenshots. Record installation commands and
registry domains, environment changes, risks and migrations in the PR.
Update the task handoff with exact results, unfinished work and branch/PR.
Checkpoint runnable changes; squash wip commits before opening a PR.

Keep UI, services, persistence and OCR worker separate. Validate API inputs and
enforce ownership/roles server-side. Never expose secrets or internal errors.
Use environment configuration for addresses. No .env, node_modules or build output
in Git. Do not amend merged migrations. Follow the BoldKit dry-run and theme
rules in the plan when the ui-theme task begins.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
