# perf/navigation

## Spec

- Operator reports sluggish browsing and confirms Supabase is in Tokyo.
- Owner: codex. Changes prepared in the working tree; branch workflow awaiting
  operator clarification because the latest supplied AGENTS.md requires a branch
  from dev and PR into dev, superseding the earlier direct-main instruction.
- Scope: remove redundant Proxy auth; add request-scoped server page authorization;
  migrate page auth calls; optimize library editor/read service queries and public
  explore fetch concurrency; tests, README, CHANGELOG, this handoff, and explicitly
  shared hosting config vercel.json (single hnd1 region, no services/routing changes).
- Preserve live role/block/deleted-account checks in Auth.js and every API guard.
  No cross-request session cache, no stale authorization TTL, no production DB writes.
- Validate authorization regression, library ownership and production desktop/mobile
  workflows. Run format/lint/typecheck/unit/build/e2e, inspect CI and report evidence.
- No deployment command. Main push may trigger the existing Vercel Git integration.

## Status

- Agent: codex
- Branch: main working tree only; no task commit or push.
- Findings:
  - Production /login header: X-Vercel-Id hkg1::iad1::..., while DB is Tokyo.
  - Anonymous sample TTFB: health 0.792s, login 0.472s, dashboard 0.449s,
    explore 1.390s. Single observations include network/cold-start noise.
  - Auth Proxy reads the DB before the page/API reads it again. Installed Next.js
    auth guide explicitly advises avoiding DB checks in Proxy and makes it optional.
  - Library editor fetches library metadata twice before fetching questions.
  - Explore serializes session lookup before a public-data lookup it can overlap.
- Implementation prepared: server page guards, request-scoped session cache,
  library editor query consolidation, concurrent public explore reads, hnd1 config.
- Checks: lint, typecheck and production build passed. Unit tests: 131 passed,
  17 DB tests skipped. Desktop/mobile e2e: 6 passed, 4 DB tests skipped.
  Production middleware manifest has no middleware or Proxy functions.
- Environment/installation/migrations: no .env changes, installations, dependency
  updates or migrations. No registry domains accessed for installation.
- Risk: moving authorization from Proxy to server pages requires every future
  private page to use the guard; APIs retain their independent authorization.
  Authenticated DB e2e and live hnd1 verification remain pending.
- Measurement limitation: the automatic command review rejected the combined local
  temporary-DB benchmark/server-start command with "blocked by policy". Did not
  repeat that denied action or benchmark against the production database. Removed
  the unvalidated optional benchmark script. Use existing CI PostgreSQL integration
  tests, unit regression tests and read-only production HTTP timing samples instead.
- Remaining: operator confirmation of task scope/workflow; branch/PR or authorized
  push; full DB CI; deployed timing/region verification. No deployment performed.
