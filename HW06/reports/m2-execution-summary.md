# M2 FR-01 Execution Summary

M2 now has a complete 55-case executable inventory, real disposable execution, case-level results,
Excel output, and three evidence-backed local bug reports. Requirement failures remain failures.

## Case outcome

| Outcome | Cases |
|---|---:|
| PASS | 26 |
| FAIL — genuine requirement/security defect | 28 |
| INCOMPLETE — UI evidence unavailable | 1 |
| **Total** | **55** |

Defect grouping:

- `BUG-FR01-005`: 23 name/email/password validation partitions accepted with HTTP 200.
- `BUG-FR01-006`: 4 uniqueness/replay/concurrency cases accepted duplicates.
- `BUG-FR01-007`: 1 SEC-01 case confirmed plaintext password storage.

`TC-FR01-041` remains `INCOMPLETE`: the API accepted/stored the XSS-shaped name, but no reviewed current
UI route and human browser screenshot demonstrate how that value is rendered. It is not counted as a bug.

## External adapters

- `TC-FR01-038`: evidence complete, SEC-01 failed, cleanup complete.
- `TC-FR01-039/040`: schema and unrelated users unchanged, cleanup complete.
- `TC-FR01-051`: two concurrent HTTP 200 responses, two matching users, both cleaned.
- `TC-FR01-053`: exact-password login returned 200; schema/unrelated users unchanged; cleanup complete.

## Retained outputs

- CLI: `newman/reports/fr01/fr01-newman-console.txt`
- Sanitized JSON: `newman/reports/fr01/fr01-newman-sanitized.json`
- HTML without sensitive request/response data: `newman/reports/fr01/fr01-newman-report.html`
- Case result matrix: `newman/reports/fr01/fr01-case-results.json`
- Workbook: `test-cases/HW06-test-cases.xlsx`, sheet `FR-01`, 55 rows
- Isolation/run details: `reports/m2-run-manifest.md`
- Bug reports: `bug-reports/BUG-FR01-005.md` through `BUG-FR01-007.md`

## Human review and issue publication

All three screenshots were captured by the student from real Newman/sanitized evidence; no image content
was generated or altered. IDs use `BUG-FR01-005`–`007` because `BUG-FR01-001`–`004` already exist in the
target GitHub repository from HW02. After explicit approval to publish student ID `23120170`, the reviewed
reports were created as public issues:

- `BUG-FR01-005`: https://github.com/thu2005/CSC13003_eshop/issues/66
- `BUG-FR01-006`: https://github.com/thu2005/CSC13003_eshop/issues/67
- `BUG-FR01-007`: https://github.com/thu2005/CSC13003_eshop/issues/68

The issue bodies link to screenshot paths in the `Software-testing` repository. Those raw-image links become
resolvable only after the corresponding HW06 files are committed and pushed; the issues themselves and their
text evidence are already public.

