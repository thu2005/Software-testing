# M3 FR-09 Execution Summary

M3 has a 58-case executable inventory (51 audited AI + 7 student), real disposable execution, case-level
results, an Excel sheet and four local bug reports. Requirement failures remain failures; no oracle was
changed to make a case pass.

## Case outcome

| Outcome | Cases |
|---|---:|
| PASS | 21 |
| FAIL — genuine requirement/security defect | 20 |
| CAPTURED — exploratory (`INCOMPLETE` oracle), behavior recorded, no verdict | 16 |
| INCOMPLETE — SEC-04 needs UI evidence (`TC-FR09-047`) | 1 |
| **Total** | **58** |

## Defect groups

| Bug | Requirement | Failing cases | Summary |
|---|---|---|---|
| `BUG-FR09-001` | FR-09 formula | 001, 014, 028, 039, 040, 044, 045, 048, 053, 054, 058 (11) | percent coupon returns `discount_amount = -4500000`, `final_amount = 5000000` for SAVE10 / 500000 |
| `BUG-FR09-002` | C3 (`>=`) | 013, 025, 052 (3) | total exactly equal to the minimum is rejected (HTTP 400) |
| `BUG-FR09-003` | C4 / SEC-02 | 029, 030, 031, 056 (4) | no / malformed / expired / tampered / `alg: none` token still gets HTTP 200 |
| `BUG-FR09-004` | C5 + C4 | 036, 037 (2) | usage limit follows body `user_id`, not the token identity |

Case `013` and `052` would also expose `BUG-FR09-001` once the boundary is fixed; they are filed under the
primary cause observed today.

## Requirement matrix (normative results)

| Condition / rule | Evidence | Result |
|---|---|---|
| C1 active coupon exists | 003–009 (+ inactive fixture 008) | PASS |
| C2 not expired | 009, 058 (yesterday / tomorrow) | 009 PASS; 058 FAIL only through BUG-001 (yesterday correctly rejected) |
| C3 `>=` | 013–019, 052 | exact minimum FAIL (BUG-002); below-minimum and invalid totals PASS |
| C4 valid JWT | 028–031, 056 | FAIL (BUG-003) |
| C5 per-user usage | 040–045, 053–055 | PASS for at/above limit, per-coupon, per-user and transition; identity binding FAIL (BUG-004) |
| Percent formula | 001, 014, 048 | FAIL (BUG-001) |
| Fixed formula | 002, 024, 041, 049 | PASS |
| SEC-05 | 046 (tables unchanged) | PASS |

## Exploratory captures (no verdict)

`010–012` (case/whitespace code: HTTP 404), `020` numeric-string total (HTTP 200), `021/022` boolean/object
total (400), `023` float total (200), `026/027` fixed > total and percent 150 (400), `032–035`, `038`
(`user_id` missing/null/string/nonexistent/zero all HTTP 200), `050` error shape, `051` usage before/after both 0.
Step 3 of `TC-FR09-057` (no body) returned HTTP 500; the case still passes because a non-2xx rejection with no
discount fields satisfies the documented rule, and the following valid request was served.

## Retained outputs

- CLI: `newman/reports/fr09/fr09-newman-console.txt`
- HTML (sensitive data skipped): `newman/reports/fr09/fr09-newman-report.html`
- Sanitized JSON: `newman/reports/fr09/fr09-newman-sanitized.json`
- Case matrix: `newman/reports/fr09/fr09-case-results.json`
- Workbook: `test-cases/HW06-test-cases.xlsx`, sheet `FR-09`, 58 rows (sheet `FR-01` untouched)
- Run/isolation details: `reports/m3-run-manifest.md`
- Bug reports: `bug-reports/BUG-FR09-001.md` – `BUG-FR09-004.md`

## Still human-owned

- Header evidence: `reports/screenshots/m3-fr09-student-header.png` (Postman Console, `X-Student-Id=23120170` on
  `POST /api/apply-coupon`, HTTP 200), captured by the student.
- Screenshots (`reports/screenshots/BUG-FR09-00*.png`) and GitHub Issues #69–#72 are recorded in the bug
  reports and the workbook.
- `TC-FR09-047` UI evidence captured: `reports/screenshots/TC-FR09-047-checkout-xss-code.png` (web Checkout,
  code `<script>alert(1)</script>`: shown only as input text, the error message does not echo the code, no script
  element injected, no dialog). The case verdict in the workbook is left for the student. The AI-audit Entry #5 verdict is the student's to confirm.
