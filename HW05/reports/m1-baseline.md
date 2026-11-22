# M1 — Baseline, Contract and Data Model

## 1. Execution status

| Field | Value |
|---|---|
| M1 status | **COMPLETE — known access-control defect recorded** |
| Smoke execution | 22/11/2026 21:26:01 (Asia/Bangkok) |
| Base URL | `http://localhost:3000` |
| SUT repository | `CSC13003-eshop/` |
| SUT branch / commit | `main` / `85af3ba` |
| Course repository commit before M1 | `b0f83ad` |
| Evidence | `perf/results/smoke/m1-coupon-smoke.json` |

The SUT working tree was already dirty before M1: `backend/database.sqlite` and several
`frontend-web` files were modified, while `backend/node_modules/` was untracked. M1 did not
restore, delete, or overwrite those changes. Starting the backend used the current database;
the smoke coupon was removed before the run ended.

## 2. Non-duplicated workflow

Selected workflow:

`Admin Login → Coupons List → Create Coupon → Verify Coupons List → Delete Coupon → Verify Deletion`

This is distinct from the three workflows already selected by other group members:

1. Products / Search / Cart / Checkout.
2. Category Management CRUD.
3. Admin Orders / Users / Order Status.

The workflow covers the required groups without borrowing their transactional scope:

| Group | Samplers |
|---|---|
| Auth-heavy | `POST /api/login` |
| Read-heavy | Three `GET /api/coupons` checks |
| Transactional | `POST /api/admin/coupons`, `DELETE /api/admin/coupons/${couponId}` |

## 3. Contract map

| # | Sampler | Auth / input | Expected response | Extraction / assertion |
|---:|---|---|---|---|
| 1 | `POST /api/login` | JSON `email`, `password` | HTTP 200; body contains `token` and admin user | Extract `$.token`; assert non-empty JWT and `user.role = admin` |
| 2 | `GET /api/coupons` | `Authorization: Bearer ${token}` | HTTP 200; JSON array | Record baseline count; assert valid array |
| 3 | `POST /api/admin/coupons` | Bearer token; CSV-driven coupon JSON | HTTP 200; `message = Coupon created`; numeric `id` | Extract `$.id` into `couponId`; assert numeric ID |
| 4 | `GET /api/coupons` | Bearer token | HTTP 200; created ID/code appears exactly once | Assert `${couponId}` and generated code exist |
| 5 | `DELETE /api/admin/coupons/${couponId}` | Bearer token; ID from sampler 3 | HTTP 200; `message = Coupon deleted` | Assert success message |
| 6 | `GET /api/coupons` | Bearer token | HTTP 200; deleted ID/code absent | Assert cleanup and final count equals baseline |

Contract sources:

- `CSC13003-eshop/backend/server.js`: implemented routes and response fields.
- `CSC13003-eshop/api_specification.md`: login, coupon list, create and delete contract.
- `CSC13003-eshop/README.md`: FR-02, FR-12 and FR-17.
- `CSC13003-eshop/backend/database.js`: seeded admin account and coupon schema.

The initial proposal included `GET /api/admin/dashboard`, `PUT /api/coupons/:id`, and
unprefixed coupon writes. None exist in this SUT version. FR-17 specifies Create / View /
Delete, so M1 removes Dashboard and Update rather than modifying the SUT or testing fictional
endpoints.

### Negative authorization result

The positive smoke confirms that a valid admin JWT works. A separate black-box check at
21:57:08 on 22/11/2026 logged in with a seeded account whose role was `user`, then called
`POST /api/admin/coupons`. Expected HTTP 401/403; actual HTTP 200 with
`{"message":"Coupon created","id":6}`. The coupon was deleted with an admin token and the
catalogue returned to four coupons. Evidence is stored at
`perf/results/smoke/m1-admin-authorization.json`; the local report is
`bug-reports/BUG-FR12-001.md`.

This confirms a functional FR-12 access-control defect, not a performance-test failure. It
does not invalidate the positive admin workflow, but the bug must remain visible in reports
and must not be misclassified as a load-induced error.

## 4. Smoke result

| Step | Result | Elapsed |
|---|---|---:|
| `POST /api/login` | PASS | 109 ms |
| `GET /api/coupons` — baseline | PASS | 25 ms |
| `POST /api/admin/coupons` | PASS | 24 ms |
| `GET /api/coupons` — verify create | PASS | 6 ms |
| `DELETE /api/admin/coupons/:id` | PASS | 21 ms |
| `GET /api/coupons` — verify delete | PASS | 5 ms |

- Generated code: `H5M1202611221426013881`.
- Extracted coupon ID: `5`.
- Coupon counts: `4 → 5 → 4`.
- Cleanup: verified; no smoke coupon remained.

These timings only prove functional wiring on one local request sequence. They are not a
performance baseline and must not be quoted as Load/Stress/Spike metrics.

## 5. CSV data model

`perf/data/coupons.csv` currently contains 1,000 rows and six columns:

| Column | Rule |
|---|---|
| `couponSuffix` | Unique, zero-padded seven-digit value; one row per iteration |
| `type` | Alternates between `percent` and `fixed` |
| `discountValue` | Positive value compatible with the selected type |
| `minOrderAmount` | `100000`, satisfying FR-17's non-negative constraint |
| `expiredAt` | Future ISO date generated at data-generation time |
| `maxUsesPerUser` | `1`, satisfying the minimum constraint |

Validation result: **1,000 rows, 1,000 unique suffixes, 0 malformed rows**.

The JMeter code will be `${runId}${couponSuffix}`. `runId` changes per execution, while the
CSV Data Set must use `recycle=false`, `stopThread=true`, `shareMode.all`. The final row count
is not fixed at 1,000: after M2 calibration it must be regenerated to estimated iterations
of the longest scenario plus a 20% margin.

Credentials and JWTs are not stored in the CSV or evidence JSON. Credentials are supplied
at runtime; the JWT is extracted from the login response.

## 6. Environment baseline

| Component | Value / status |
|---|---|
| Hostname | `DESKTOP-S4URBC7` |
| Hardware | Lenovo `20XW00QNUS`; Intel Core i7-1185G7; 4 cores / 8 logical processors; 34,052,562,944 bytes RAM |
| OS | Windows 11 Pro 64-bit, version `10.0.26100`, build `26100` |
| Node.js | `v22.16.0` |
| npm | `10.9.2` via `npm.cmd` |
| Java | OpenJDK `17.0.17` 64-bit |
| Python | `3.13.5` |
| JMeter | `5.6.3`; verified via `C:\Users\X1 Carbon\apache-jmeter-5.6.3\bin\jmeter.bat -v` |
| PowerShell scripts | Machine policy blocks direct `.ps1`; verified process-scoped `-ExecutionPolicy Bypass` works without changing system policy |

## 7. M1 quality gate

- [x] Workflow is unique within the group list supplied by the student.
- [x] Every active endpoint exists in source and API documentation.
- [x] Admin positive smoke sequence passes in real execution.
- [x] Create `id` is carried to Delete and cleanup is verified.
- [x] CSV generator produces collision-free, schema-valid data.
- [x] Repository, toolchain, OS and hardware baseline are recorded.
- [x] JMeter 5.6.3 starts successfully with the installed JDK 17.
- [x] Negative admin-role authorization check executed; `BUG-FR12-001` recorded and test
      coupon cleanup verified.
- [x] JMeter evidence plan reran the authorization oracle; native PNG and raw JTL retained,
      issue #65 updated, and cleanup DELETE returned HTTP 200.

M1 is complete. M2 calibration may begin; `BUG-FR12-001` remains an open functional defect
tracked in [CSC13003_eshop issue #65](https://github.com/thu2005/CSC13003_eshop/issues/65).
Its native screenshot is retained locally and attached to
[issue comment `7081654450`](https://github.com/thu2005/CSC13003_eshop/issues/65#issuecomment-7081654450)
using GitHub CLI `--attach`.
