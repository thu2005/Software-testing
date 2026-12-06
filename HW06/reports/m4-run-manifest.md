# M4 FR-17 Run Manifest

## Run identity and isolation

| Field | Value |
|---|---|
| Run | `M4-FR17-20261207` |
| Date/time zone | 07/12/2026, ICT (UTC+7) |
| SUT revision | `85af3ba875c88283615e22cb108f13e2fccaf0e9` |
| Disposable root | `D:/testing/CSC13003/Software-testing/HW06/.runtime/sut-m4-20261207` (fresh copy, re-seeded at server start) |
| Server working directory | Disposable root `backend/` (`node server.js`) |
| Fixture helper | `api-tests/scripts/fr09-fixture-helper.js` (shared; used for forged tokens, `/tables` integrity snapshots and `/record`) on `127.0.0.1:3100` |
| Newman | `6.2.1`; `newman-reporter-htmlextra 1.23.1` with `skipSensitiveData` |

| Isolation check | Result |
|---|---|
| Original DB SHA-256 before / after | `2F7F1A52377CFCF8674623F79F95B2A5EB13579F0801DFB8B54DD198FADCC9C8` / unchanged |
| Disposable DB SHA-256 after stop | `D13DE084DC7259F8BFFE57D0DDF97096103E53C1012EA114A15410DCB1E98E2E` |
| Tables after final run (helper `/tables`) | `coupons = 4`, `users = 2`, `coupon_usage = 0` — seed state |
| Servers after evidence capture | stopped; no listener on 3000/3100 |

FR-17 uses only the public APIs for fixtures, creation, verification and cleanup (`POST /api/admin/coupons`, `GET /api/coupons`,
`DELETE /api/admin/coupons/:id`, register/login, `DELETE /api/admin/users/:id`). The helper is used only for forged tokens and
table-integrity counts (SEC-05).

## Execution totals

| Metric | Result |
|---|---:|
| Reviewed cases / iterations | 65 |
| AI-generated / student-added | 59 / 6 |
| Newman requests (incl. script `pm.sendRequest`) | 757 — all with `X-Student-Id: 23120170` |
| Newman assertions | 762 |
| Assertion failures | 88 |
| Case outcomes | 19 PASS / 28 FAIL / 17 CAPTURED / 1 INCOMPLETE |
| Defect groups | 3 (`BUG-FR17-001`–`003`) |

## Evidence hashes

| File | SHA-256 |
|---|---|
| `newman/reports/fr17/fr17-newman-console.txt` | `2451B875D1836CA398153ABE5975300F1669987AA7D125EF92713014C9A45728` |
| `newman/reports/fr17/fr17-newman-report.html` | `42679A8DCD33052BCF26F744C365C7B5A8F64BF4439966BD9C3D44114BFE5AAD` |
| `newman/reports/fr17/fr17-newman-sanitized.json` | `EC26ADB08878079740EF2C6A00D425F1C96C50A65CBFD22932ACA616E2A4C1F4` |
| `api-tests/collections/HW06-FR17.postman_collection.json` | `D72DAF9BEF26EEE278B6FEF8BA4DD290EC202A909634BAE9ED87B38169DD0C15` |
| `api-tests/data/fr17-reviewed-cases.json` | `4D9ECA34562212F2029F781CEDA261E04F8E72599565EDD900B70DD35CDBC8F3` |

Raw Newman JSON, credentials and helper records stay under ignored `.runtime/private-evidence/`. HTML, console and sanitized JSON
were scanned for JWT prefixes, admin/registration passwords and the SUT signing key; none were found.
