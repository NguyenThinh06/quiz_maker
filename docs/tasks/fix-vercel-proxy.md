# fix/vercel-proxy

## Spec

- Fix Vercel rejecting the 1.03 MB Edge middleware bundle on the 1 MB plan.
- Scope: rename `src/middleware.ts` to `src/proxy.ts`, preserve route access
  checks, add production e2e coverage in `tests/e2e/proxy.spec.ts`, and update
  this handoff. No dependency, environment, database, or UI changes.
- Follow the installed Next.js 16 Proxy guide: Proxy uses Node.js by default;
  do not set a runtime option in the Proxy configuration.
- Operator explicitly requested editing main directly on 2026-11-20,
  overriding the normal feature branch and PR workflow for this fix.
- No deployment commands.

## Status

- Current agent: codex
- Branch: main
- Completed: migrated `src/middleware.ts` to `src/proxy.ts` with unchanged
  auth, access decisions, and matcher. Added production e2e coverage for
  protected route redirects and public session endpoint on desktop/mobile.
- In progress: none in the implementation.
- Validation:
  - `npm run format:check`: PASS after formatting the new test file.
  - `npm run lint`: PASS.
  - `npm run typecheck`: PASS.
  - `npm run build`: PASS; no middleware deprecation warning.
  - `.next/server/functions-config-manifest.json`: `/_middleware` has
    `runtime: nodejs`; `.next/server/middleware-manifest.json` has an empty
    middleware map and sortedMiddleware list. No Edge middleware generated.
  - `npm test` with local environment: 79 passed, 2 failed in existing S3
    upload integration tests because MinIO at localhost:9000 is unavailable.
    Docker Desktop is stopped. No unrelated application changes made.
  - `$env:CI='true'; npm test`: PASS, 14 files / 81 tests. Existing tests
    conditionally bypass DB/S3 integration bodies in CI; this does not
    establish that S3 integration passed locally.
  - Production e2e: PASS, 4 tests across desktop/mobile, with
    `NEXT_PUBLIC_APP_URL=http://localhost:3100`, matching AUTH_URL, and the
    non-secret CI AUTH_SECRET in the test process only.
  - `git diff --check`: PASS.
- Installation commands / registry domains: none.
- Environment changes / migrations: none.
- Risk: request interception moves from Edge to Node.js; local manifests and
  production requests confirm that runtime. Vercel deployment has not been
  executed or verified by this task.
- Delivery: direct main commit `fix(deploy): run authentication proxy in Node.js`;
  final publish command `git push origin main`. No PR per operator instruction.
- Remaining: external Vercel deployment verification; optional local S3
  integration rerun once MinIO is available.

## Handoff log

- 2026-11-20: codex accepted the operator's direct-main fix request.
- 2026-11-20: codex completed the migration, production build and routing
  checks; recorded the separate local infrastructure test limitation above.
