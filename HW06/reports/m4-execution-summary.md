# M4 FR-17 Execution Summary

M4 has a 65-case executable inventory (59 audited AI + 6 student), real disposable execution, case-level
results, an Excel sheet and three local bug reports. Requirement failures remain failures; no oracle was
changed to make a case pass.

## Case outcome

| Outcome | Cases |
|---|---:|
| PASS | 19 |
| FAIL — genuine requirement/security defect | 28 |
| CAPTURED — exploratory (`INCOMPLETE` oracle), behavior recorded, no verdict | 17 |
| INCOMPLETE — SEC-04 needs UI evidence (`TC-FR17-052`) | 1 |
| **Total** | **65** |

## Defect groups

| Bug | Requirement | Failing cases | Summary |
|---|---|---|---|
| `BUG-FR17-001` | FR-17 required fields | 003, 004, 005, 012, 013, 017, 021, 027, 030, 032, 036, 039, 040 (13) | missing / `null` / empty required field returns HTTP 200 and a half-empty coupon is persisted |
| `BUG-FR17-002` | FR-17 value rules | 006, 014, 015, 018, 019, 022, 029, 031, 033, 034, 037, 051, 059 (13) | wrong type or out-of-range value (`type`, `discount_value <= 0`, `min_order_amount < 0`, `max_uses_per_user < 1`, numeric `code`) is accepted and stored |
| `BUG-FR17-003` | FR-12 / SEC-03 | 049, 064 (2) | a normal user's token (also with a forged `role` body field or `X-Role` header) creates coupons; related issue #65 |

## Requirement matrix (normative results)

| Rule | Evidence | Result |
|---|---|---|
| Valid create + persistence (percent, fixed) | 001, 002, 054 | PASS |
| Boundaries `discount_value = 1` / 100, `min_order_amount = 0`, `max_uses = 1` | 020, 025, 028, 035 | PASS |
| Large `max_uses` (2^31-1, 2^53-1), date round trip, usable by apply | 061–063 | PASS |
| Unique code | 007, 057, 065 (seeded SAVE10 unchanged), 060 (race: one 200, one 500, one row) | PASS |
| Required fields | 003–005, 012–013, 017, 021, 027, 030, 032, 036, 039–040 | FAIL (BUG-001) |
| Value rules | 006, 014–015, 018–019, 022, 029, 031, 033–034, 037, 059 | FAIL (BUG-002) |
| SEC-02 (no / malformed / expired / tampered / `alg: none` token) | 044–048 | PASS |
| SEC-03 / FR-12 (non-admin) | 049, 064 | FAIL (BUG-003) |
| SEC-05 (SQL in `code`; `DROP TABLE` in `type`) | 050 captured, 051 | tables intact in both; 051 FAIL only through BUG-002 |

## Exploratory captures (no verdict)

All returned HTTP 200 with JSON keys `message` and `id`: case-variant duplicate `save10` (008), padded code stored
untrimmed (009), Unicode (010) and 300-character codes (011), `type = PERCENT` stored as-is (016), numeric-string `"15"`
(023, stored as the number 15), `0.5` (024), percent 101 (026), `max_uses = 1.5` (038), `expired_at` = `not-a-date`
(041), 2020-01-01 (042) and an offset date-time (043, stored verbatim), SQL-shaped `code` stored verbatim (050), extra
`is_active: 0` ignored (stored active, 053), invalid-`type` response observed (055), success shape (056), and recreating a
deleted code (058). These are not bugs: the requirements do not define them.

## Retained outputs

- CLI: `newman/reports/fr17/fr17-newman-console.txt`
- HTML (sensitive data skipped): `newman/reports/fr17/fr17-newman-report.html`
- Sanitized JSON: `newman/reports/fr17/fr17-newman-sanitized.json`
- Case matrix: `newman/reports/fr17/fr17-case-results.json`
- Workbook: `test-cases/HW06-test-cases.xlsx`, sheet `FR-17`, 65 rows (other sheets untouched)
- Run/isolation details: `reports/m4-run-manifest.md`
- Bug reports: `bug-reports/BUG-FR17-001.md` – `BUG-FR17-003.md`

## Human-provided evidence

- Screenshots (`reports/screenshots/BUG-FR17-00*.png`) and GitHub Issues #73–#75 are recorded in the bug reports and workbook.
- Header evidence: `reports/screenshots/m4-fr17-student-header.png` (Postman Console, `X-Student-Id=23120170` on
  `POST /api/login` and `POST /api/admin/coupons`, HTTP 200), captured by the student.
- `TC-FR17-052` UI evidence: `reports/screenshots/TC-FR17-052-admin-coupon-list-xss-code.png` (code `<script>alert(1)</script>`
  shown as text, no injected script element, no dialog; test coupon deleted afterwards). The workbook verdict is the student's.
- The verdicts of AI-audit Entries #6 and #7 are recorded as `INCOMPLETE`; the student confirms them.
