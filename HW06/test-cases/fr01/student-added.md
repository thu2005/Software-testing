# Stage 7 Student-Added Test Cases — FR-01 `POST /api/register`

**Author:** Nguyễn Đoàn Xuân Thu — 23120170  
**Date:** 05/12/2026  
**Count:** 5 genuinely new cases

These cases are separate from the 50 AI-generated cases and do not count corrected AI cases as
student additions.

| ID | Category | Requirement | Input / action | Expected result | Setup / cleanup | Why AI missed this |
|---|---|---|---|---|---|---|
| TC-FR01-051 | state/concurrency | FR-01 unique email | Send two registration requests concurrently with the same new email and otherwise valid data. | Exactly one user exists for the email; one request succeeds with documented 200 schema and the competing request is rejected. The rejection status/body are unspecified. | Unique run-scoped email; capture both responses; delete the single created user. | The AI covered a pre-existing duplicate and sequential replay, but not a race between two requests that both observe the email as initially absent. |
| TC-FR01-052 | domain/password-boundary | FR-01 | Register with the exact eight-character password `Aa1&bcde`. | 200 with documented success schema because length and all required classes are satisfied and `&` is explicitly allowed. | Unique email; delete created user. | Generated valid-password cases used `!`; they did not independently exercise `&`, a documented character that is commonly mishandled by regex escaping or query-string assumptions. |
| TC-FR01-053 | security/SEC-05 | FR-01; SEC-05; API spec §1.2 | Register and then log in using a valid complex password containing SQL metacharacters, for example `Aa1!';--x`. | Registration returns 200; login with the exact password returns 200; database schema and unrelated users remain unchanged. | Snapshot safe user/schema counts in the isolated DB; unique email; delete created user. | AI placed SQL metacharacters in `name` and `email`, but missed the password path, which is processed through hashing and later reused by login. |
| TC-FR01-054 | security/overposting | API request contract gap | Send valid registration fields plus client-controlled `id: 1`. | `INCOMPLETE`: capture whether the extra field is ignored or rejected; verify no existing record is overwritten and any created user's ID is not forced to `1`. No exact response oracle is claimed. | Preserve seed user ID 1; use unique email; compare seed/new records; delete only the created user. | The AI tested `role` mass assignment but not primary-key overposting, which threatens record integrity through a different field and side effect. |
| TC-FR01-055 | state/response-integrity | FR-01; API spec §1.1 | Register a valid user, then resolve the returned numeric `id` through an isolated admin verification request/DB diagnostic. | HTTP 200 schema is valid and the returned `id` identifies exactly the newly created email/name, not a pre-existing or unrelated record. | Unique email; capture ID; verify mapping without exposing credentials; delete that ID and verify absence. | AI checked the ID type and login persistence separately, but did not verify that the response ID actually maps to the resource created by that request. |

## Stage 7 review

- All five risks are absent from `TC-FR01-001`–`TC-FR01-050`.
- `TC-FR01-051`, `052`, `053`, and `055` have requirement-backed pass/fail invariants.
- `TC-FR01-054` is intentionally exploratory because unknown-field handling is not documented; only
  record-integrity observations are safety-gated.
- Every created account must use a run-scoped email and be removed from the disposable database.

