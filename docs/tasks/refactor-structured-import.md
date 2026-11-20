# refactor/structured-import

## Spec

- Operator request (2026-11-20): review the project and refactor away MinIO,
  PDF/image/OCR; keep Excel/CSV/JSON import and manual question editing.
- Scope: source and import services, parsers, validation, related API routes,
  preview/import/dashboard/library UI links and copy, route protection, tests,
  screenshots, package.json/lockfile, compose.yaml, .env.example, README,
  docs/plan.md and this handoff. Also guard the existing demo-login authorize
  callback against production use, found during the project audit; cover it
  with a focused regression test. Remove unused S3 adapter, OCR worker/models,
  Dockerfiles and OCR endpoints. Preserve unrelated application behavior.
- Continue on main per the operator's direct-main instruction this session.
- Store imported content and metadata in PostgreSQL; do not retain original
  file binaries. Preserve existing DB records, migrations, and the legacy
  fileKey column so rollout requires no database migration.
- Separate browser-safe parsing from persistence. Validate imported questions,
  refuse malformed/empty content, never fabricate fallback questions/answers,
  enforce source/library ownership and return safe API errors.
- Keep preview/edit/create-library and append-to-library flows working.
- Preserve the existing UI theme. Capture affected desktop/mobile screens.
- No deployment, no deletion of existing storage objects/volumes or DB data.

## Status

- Agent: codex
- Branch: main
- Completed:
  - Reviewed auth/access control, library/question, quiz/scoring/results, admin,
    source/import, Prisma schema, API/UI references, CI, Compose and docs.
  - Replaced binary upload/storage with validated, normalized JSON in PostgreSQL.
    Parser is browser-safe; workbook decoding and DB transactions stay server-side.
  - Kept source preview/edit, single/bulk create and append-to-library flows;
    imported IDs are deduplicated and appended questions use the maximum order index.
  - Removed S3 adapter/SDK, OCR API/worker/models/Dockerfiles, removed file types
    and templates, outdated UI links and environment/Compose settings.
  - Retained legacy JSON/CSV content reading and existing schema/migrations;
    list/detail responses omit legacy storage keys; lists omit large rawText.
  - Reject malformed/empty input, invalid/missing answers and foreign sources;
    no fallback questions or invented answers. API errors no longer expose
    internal exceptions in the changed import endpoints.
  - Restricted demo credential authorization to development, with regression tests.
  - Updated README, current plan scope and CHANGELOG. Historical task specs remain.
- Findings: structured uploads unnecessarily write original files to S3;
  client preview imports a service containing Prisma/storage dependencies;
  failed parsing can fabricate questions; OCR API remains reachable although
  PDF/images are already rejected by upload validation.
- In progress: none; implementation and verification complete.
- Validation:
  - `npm test`: 109 passed across 17 files, local mode (not CI bypass).
    New import/source/API/auth tests mock persistence and do not need storage.
  - Production e2e: 6 passed, including real PostgreSQL-backed import/edit/create,
    CSV/Excel append and source deletion preserving questions on desktop/mobile.
    Each test creates its own user and removes it in finally.
  - First mobile e2e found an upload toast intercepting the preview link.
    Added a close button and exercised dismissal through the UI; rerun passed.
  - Final `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`,
    `npm run format:check`, `git diff --check` and
    `docker compose --env-file .env.example config --quiet`: PASS.
  - Final production e2e: 6/6 PASS (34.0s) with E2E_DATABASE_TESTS=true,
    NEXT_PUBLIC_APP_URL/AUTH_URL=http://localhost:3100 and the non-secret CI
    AUTH_SECRET in the command environment. Also confirms the removed OCR API
    returns 404 and PDF upload is rejected. All fixture users cleaned up.
  - Captured and inspected desktop/mobile screenshots for import, source preview,
    dashboard sources and library import dialog in docs/screenshots. Adjusted
    preview header wrapping and dialog title clearance for mobile.
  - Build manifests still declare `/_middleware` runtime nodejs with no Edge middleware.
- Install commands / domains:
  - `npm uninstall @aws-sdk/client-s3` (registry.npmjs.org).
  - `npm install --save-exact https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`
    (cdn.sheetjs.com and registry.npmjs.org). Followed official SheetJS NodeJS
    installation documentation; the npm-registry 0.18.5 release is outdated.
  - No new package family added; removed the storage SDK and updated the existing
    workbook parser to address the old SheetJS advisories.
  - `npm audit` / `npm audit --omit=dev --json`: 5 high findings remain in Zod
    and the Prisma/config/effect/deepmerge-ts dependency tree. Suggested fixes
    involve major-version upgrades. No `npm audit fix --force` was run; a
    Prisma/Zod major migration is outside this OCR/storage removal task.
- Environment: remove S3/MINIO/OCR settings from examples; no .env edits.
- Migrations: none; preserve legacy source status/fileKey compatibility.
- Risks/compatibility:
  - Original files are not retained; existing S3 objects and Docker volumes are
    untouched, including when deleting a legacy source record.
  - Old OCR/Markdown contents need conversion to supported JSON or reimport.
    Existing questions/libraries/results are not removed.
  - Application limit: 10MB per file, 2,000 questions per import; hosting can
    impose a lower request limit. E2E database mode is opt-in and must use a test DB.
- Implementation checkpoint: `8281e2e` on main.
- Delivery: main, direct commits per operator instruction; final publish command
  `git push origin main`. No PR or deployment commands.
- Remaining implementation work: none in this task. Prisma/Zod major-version
  security remediation and hosted deployment verification remain separate work.

## Handoff

- 2026-11-20: user confirmed Excel/CSV/JSON plus manual entry only.
- 2026-11-20: core refactor checkpoint 8281e2e; completed final production
  verification and screenshots. No unfinished OCR/storage removal work.
