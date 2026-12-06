# Postman / Newman Features Actually Used

Only features with evidence in the repository are listed. Monitors, mock servers and Postman cloud workspaces were **not** used.

| Feature | How it is used | Evidence |
|---|---|---|
| Collections (v2.1) | One collection per API: FR-01 (11 requests), FR-09 and FR-17 (4 requests each, per-case setup / target / cleanup) | `api-tests/collections/HW06-FR01|FR09|FR17.postman_collection.json` |
| Collection-level pre-request script | Injects `X-Student-Id: 23120170` into every request and logs `FRxx_HEADER_EVIDENCE` to the console | collection `event[prerequest]`; Postman Console screenshots `reports/screenshots/m1-student-header.png`, `m3-fr09-student-header.png`, `m4-fr17-student-header.png` |
| Collection-level test script | Asserts that the header is present on every request | `X-Student-Id header is present` in every Newman console |
| Environments | `baseUrl` and seeded/runtime credentials as environment variables; no secret stored in the repository (local env files are git-ignored, CI generates them in the job) | `api-tests/environments/HW06-local.postman_environment.json` (placeholders), `run-suite.js` |
| Collection variables | `runId`, `adminToken`, `adminId`, `ctx`, `helperUrl` carry state between requests of one iteration | collection `variable` blocks |
| Data-driven runs | Each collection runs over a JSON data file, one iteration per reviewed test case (55 / 58 / 65 rows) | `api-tests/data/fr01-cases.json`, `fr09-reviewed-cases.json`, `fr17-reviewed-cases.json` |
| Pre-request and test scripts | Dynamic request building, fixture creation, oracle assertions (`pm.test`, `pm.expect`), per-case evidence | scripts in all three collections |
| `pm.sendRequest` | Fixture setup, extra steps (replay, concurrency, usage transitions), verification and exact-ID cleanup inside one iteration | `fr09-engine.js`, `fr17-engine.js` |
| Newman CLI + reporters | `cli`, `json` and `htmlextra` (sensitive data skipped) reporters; non-zero exit on any failed assertion | `newman/reports/*/*-newman-console.txt`, `*-newman-report.html` |
| Newman in CI | Same orchestrator in GitHub Actions with artifact upload | `.github/workflows/hw06-api-tests.yml`, `ci/workflow-source.yml` |

The collections were generated from the reviewed case data by `build-fr01/09/17-reviewed-suite.js`, so the collection and the audited case list
cannot drift apart.
