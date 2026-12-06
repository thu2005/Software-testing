# FR-01 External Evidence Guide

**Status:** Adapters prepared; no external check has been executed yet.

All commands must target the disposable M2 workspace. Never point `FR01_DB_PATH` or
`FR01_DISPOSABLE_ROOT` at the original `CSC13003-eshop` working copy.

## TC-FR01-051 — concurrent duplicate registration

The Node runner sends two registration requests concurrently, verifies that exactly one account
exists, and cleans every matching ID even when the oracle fails.

Required environment variables:

- `FR01_BASE_URL` — disposable server URL, normally `http://127.0.0.1:3000`.
- `FR01_ADMIN_EMAIL` and `FR01_ADMIN_PASSWORD` — support credentials; never written to evidence.
- `FR01_RUN_ID` — optional run-specific suffix.
- `FR01_EVIDENCE_PATH` — optional sanitized JSON output path under the M2 evidence directory.

Run `node api-tests/scripts/run-fr01-concurrency.js`. A valid result requires one HTTP 200, one
non-200 response, one matching user after the race, and zero matching users after cleanup.

## TC-FR01-038/039/040/053 — isolated database evidence

`api-tests/scripts/fr01-db-evidence.js` records only SHA-256 fingerprints, counts and booleans. It
does not output the supplied password or stored database value.

Set:

- `FR01_DISPOSABLE_ROOT` — root of the disposable SUT copy.
- `FR01_BACKEND_DIR` — its `backend` directory containing `node_modules/sqlite3`.
- `FR01_DB_PATH` — disposable `backend/database.sqlite`.
- `FR01_DB_SNAPSHOT` — per-case baseline JSON path under `.runtime` or the evidence directory.
- `FR01_TARGET_EMAIL` — run-scoped target identity.
- `FR01_TARGET_PASSWORD` — only when checking SEC-01; kept in the process environment and never emitted.

Before the target request, run:

```text
node api-tests/scripts/fr01-db-evidence.js snapshot
```

After the target request and before cleanup, run:

```text
node api-tests/scripts/fr01-db-evidence.js verify
```

The adapter refuses a database outside `FR01_DISPOSABLE_ROOT`. SEC-01 passes only when exactly one
target user exists and its stored password differs from the supplied plaintext value. SEC-05 cases
also require unchanged schema and unrelated-user fingerprints.

## TC-FR01-041 — UI escaping

This case cannot be closed by Newman alone:

1. Register the run-scoped XSS-name fixture through the API collection.
2. Open the real UI page that renders that user-controlled name.
3. Use DevTools to confirm the value is rendered as text/escaped markup and no script executes.
4. Capture one real screenshot showing the rendered value and relevant DOM node.
5. Record the route, browser, timestamp and screenshot path, then remove the fixture.

If no current UI route renders the registered name, keep the verdict `INCOMPLETE`; do not claim a
SEC-04 pass from the API response alone.

## Evidence activation rule

Keep `externalEvidenceReady: false` until the corresponding real output has been reviewed. Only then
may the execution-data copy set it to `true` for that case. The reviewed source inventory and human
verdicts must not be rewritten.

