# fix/project-audit

## Spec

- Operator request 2026-11-20: recheck the complete project and fix remaining errors.
- Owner: codex. Branch: main, continuing the operator's direct-main instruction.
- Scope: first-party src code, tests, package manifests/lockfile, Prisma tooling
  config/schema and new additive migrations when required, CI, README, CHANGELOG and this
  handoff. Preserve the current product: manual entry and Excel/CSV/JSON only.
- Audit dependencies and fix remaining advisories with verified compatible
  versions; verify install, code quality, database tooling and production build.
- Audit session revocation/account blocking, API authorization/validation/error
  handling, question integrity, quiz submission/results and import boundaries.
- Add regression coverage for actual findings, plus production desktop/mobile e2e.
- Preserve existing migrations and application data. No deployment. No direct
  mutations to external production systems beyond the authorized main push.

## Status

- Agent: codex
- Branch: main
- Completed:
  - Zod upgraded to 4.6.7; migrated enum validation to its current API. Scoped
    @prisma/config overrides to deepmerge-ts 8.0.2 / effect 3.22.1. Kept Prisma
    Client/CLI 6.19.3; verified its config loader and client generation.
  - JWT validation refreshes role, blocked status and profile from PostgreSQL;
    missing accounts revoke the token. API requests from blocked users return
    JSON 403. Fixed the missing /blocked destination and login redirect loop;
    blocked users can see the reason and sign out through Auth.js.
  - Login callbacks accept internal paths only. Removed the client-only CAPTCHA
    and its false server-security claim; preserved Google OAuth and CSRF flow.
  - Unified intentional application errors and safe API failure responses.
    Malformed JSON/form data and validation errors return 400; internal failures
    are logged on the server and return a generic message.
  - Validated public pagination, clone payloads and bulk attempt IDs. Public
    library responses no longer expose account email addresses.
  - Partial question edits validate the complete resulting question; reject
    duplicate option IDs and invalid true/false options. Preserve order zero;
    append after the maximum existing index instead of question count.
  - Import preserves custom option IDs/canonical answer IDs and checks UTF-8
    and normalized content size before persistence.
  - Quiz submissions reject unknown/duplicate question IDs, nonexistent options
    and invalid/future start times before writing. Empty quizzes return 400.
    Public guest-result links stop revealing answers after a quiz becomes private.
  - Found missing is_public/guest_name migrations and nullable guest user IDs.
    Added 20261120120000_public_quizzes without editing the merged migration;
    guards preserve columns/values already created by db push.
  - CI now provisions PostgreSQL, migrates a fresh DB, checks schema drift,
    enables real DB tests and e2e, and runs on main/dev pushes and PRs.
    Removed the old integration tests' silent setup-failure/CI bypass behavior.
- In progress: none; implementation, verification and runtime cleanup complete.
- Checks:
  - npm ci --no-fund: PASS, 512 packages installed; Prisma postinstall PASS.
  - npm audit --audit-level=low: PASS, 0 vulnerabilities (formerly 5 high).
  - npm run typecheck / lint / test / build: PASS; 140 tests across 22 files
    with RUN_DATABASE_TESTS=true against a dedicated local PostgreSQL test DB.
  - prisma validate --config tests/fixtures/prisma.config.ts: PASS, exercises
    patched Prisma config loader rather than only parsing schema directly.
  - prisma migrate deploy on a fresh DB: PASS, both migrations applied.
  - prisma migrate diff from migrations using a separate shadow DB, and from
    the actual freshly migrated DB to the schema: both PASS, no differences.
  - Reapplied the new SQL against the already-migrated test DB: PASS; existing
    columns/index skipped. Fixture user/library/attempt counts returned to zero.
  - Focused audit e2e: 4/4 PASS (desktop/mobile), including completed sign-out.
    The test waits for sign-out navigation before reading the refreshed session;
    it does not race a cookie-renewing session request against sign-out.
  - Final full production e2e: 10/10 PASS (22.6s), including desktop/mobile
    import, manual question API, quiz scoring/guest access, role refresh,
    account blocking and sign-out. Login, blocked-login and explorer screenshots
    captured and inspected; existing import/dashboard/library captures refreshed.
  - Format check, Compose config and git diff --check: PASS.
  - Linux GitHub CI at 8a5d607: SUCCESS, 22 test files / 140 tests and 10/10 e2e
    (16.0s), fresh DB migrations/schema drift checks, install, audit 0, format,
    lint, typecheck, production build and Compose validation all passed.
    Run: https://github.com/NguyenThinh06/quiz_maker/actions/runs/44728209018
    No application code changed after this verified run; final handoff update
    only records the result and cleanup.
- Installation commands/domains:
  - npm install, npm ci --no-fund (registry.npmjs.org; locked SheetJS tarball at
    cdn.sheetjs.com); no forced audit fix or Prisma major upgrade.
  - Docker reused the cached postgres:18.7-alpine image for an isolated container.
- Environment:
  - No .env edits or production DB mutations. Test DATABASE_URL/DIRECT_URL point
    to 127.0.0.1:15433, container quizmaker-audit-20261120 with a disposable tmpfs.
  - Started Docker Desktop for validation; existing project Postgres/MinIO
    containers also resumed. Removed the disposable test container after fixture
    counts returned to zero, stopped the unused legacy MinIO container without
    deleting its volume, and left the existing local Postgres healthy.
  - Temporarily stopped the project's next dev process because it held the
    Windows Prisma engine DLL. Generation/install then passed; restarted next dev
    in the background with hidden output logs in the system temp folder. Local
    http://localhost:3000/api/health returns 200 and {"status":"ok"}.
- Risks/migrations:
  - Run npm run db:deploy for real environments before relying on a clean setup.
    The new migration is additive/relaxes guest nullability and preserves data;
    no migrations were executed against an external/production DB in this task.
  - Each authenticated JWT check reads account state from the DB for immediate
    revocation/role refresh; this adds DB work per authenticated request.
  - Recheck scoped overrides when upgrading Prisma. ESLint 9 remains pinned
    because the installed React lint plugin's peer range excludes ESLint 10;
    its npm deprecation notice is not a lint failure or an audit finding.
  - Google OAuth redirect/provider exchange cannot be verified without an
    interactive Google login. E2e uses signed local test sessions and verifies
    server authorization against real test accounts, not a production bypass.
- Checkpoint: bb18c88, main; direct commit per operator instruction, no PR.
- Verified publication: 8a5d607 on origin/main. Final documentation-only handoff
  commit follows on main. No PR, merge or deployment command was run.
- Remaining implementation work: none in this audit. Real Google OAuth login and
  production migration/deployment verification require the actual target
  environment; those were not represented as completed by local test sessions.

## Handoff

- 2026-11-20: accepted the operator's project-wide repair request.
- 2026-11-20: bb18c88 checkpoint, 8a5d607 verified on Linux CI; all fixes and
  checks complete, local dev restored, disposable DB removed, legacy MinIO stopped.
