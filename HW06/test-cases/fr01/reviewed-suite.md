# Reviewed FR-01 Test Inventory — 55 Cases

**Execution status:** Not run — harness human-reviewed and corrected on 06/12/2026.

| ID | Source | Category | Oracle | Human audit / authorship | Harness outcome | Supplemental / external capability | Expected |
|---|---|---|---|---|---|---|---|
| TC-FR01-001 | AI | domain/name | NORMATIVE | VALID | success | none | 200 JSON with message 'User registered successfully' and numeric id |
| TC-FR01-002 | AI | domain/name | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-003 | AI | domain/name | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-004 | AI | domain/name | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-005 | AI | domain/name | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-006 | AI | domain/name | INCOMPLETE | INCOMPLETE | capture | none | Name maximum length is unspecified; capture behavior without a pass/fail status oracle |
| TC-FR01-007 | AI | domain/name | INCOMPLETE | INVALID | capture | none | Allowed name character set is unspecified; capture behavior only, including persisted identity if created |
| TC-FR01-008 | AI | domain/name | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-009 | AI | domain/name | INCOMPLETE | INCOMPLETE | capture | none | Allowed name character set is unspecified; capture behavior |
| TC-FR01-010 | AI | domain/email | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-011 | AI | domain/email | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-012 | AI | domain/email | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-013 | AI | domain/email | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-014 | AI | domain/email | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-015 | AI | domain/email | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-016 | AI | domain/email | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-017 | AI | domain/email | INCOMPLETE | INVALID | capture | none | Email trimming/normalization is unspecified; capture response and persisted identity without requiring acceptance or rejection |
| TC-FR01-018 | AI | domain/email | INCOMPLETE | INVALID | capture | none | Email trimming/normalization is unspecified; capture response and persisted identity without requiring acceptance or rejection |
| TC-FR01-019 | AI | domain/email | INCOMPLETE | INCOMPLETE | capture | none | Maximum email length is unspecified; capture behavior |
| TC-FR01-020 | AI | domain/email | NORMATIVE | VALID | reject | none | Reject because email must be unique; exact error status and body are unspecified |
| TC-FR01-021 | AI | domain/email | INCOMPLETE | INCOMPLETE | capture | none | Email case-normalization and uniqueness semantics are unspecified |
| TC-FR01-022 | AI | domain/email | INCOMPLETE | INCOMPLETE | capture | none | Plus-address canonicalization is unspecified |
| TC-FR01-023 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-024 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-025 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-026 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-027 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-028 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-029 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-030 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-031 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-032 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject because the documented strong-password rule requires at least one special character from @ $ ! % * ? & |
| TC-FR01-033 | AI | domain/password | NORMATIVE | VALID | success | none | 200 documented success because all complexity rules are met at the minimum length boundary |
| TC-FR01-034 | AI | domain/password | NORMATIVE | VALID | reject | none | Reject invalid registration; exact error status and schema are unspecified |
| TC-FR01-035 | AI | domain/password | INCOMPLETE | INCOMPLETE | capture | none | Maximum password length is unspecified; capture behavior |
| TC-FR01-036 | AI | contract-gap/confirm-password | INCOMPLETE | INCOMPLETE | capture | none | README requires confirmation but API spec gives no wire field name; do not use this as a normative pass/fail oracle |
| TC-FR01-037 | AI | contract-gap/confirm-password | INCOMPLETE | INCOMPLETE | capture | none | Field name is guessed, so acceptance/rejection cannot be classified as a backend defect |
| TC-FR01-038 | AI | security/SEC-01 | NORMATIVE | VALID | success | stored-password-not-equal-input | Registration succeeds and stored password is not equal to the supplied plaintext value |
| TC-FR01-039 | AI | security/SEC-05 | NORMATIVE | VALID | capture | database-schema-intact, unrelated-users-unchanged | Input must not alter query structure or unrelated records; exact transport status is unspecified |
| TC-FR01-040 | AI | security/SEC-05 | NORMATIVE | VALID | capture | users-table-intact | Input must remain data and must not alter schema; acceptance of the literal name is not itself a failure |
| TC-FR01-041 | AI | security/SEC-04 | INCOMPLETE | INCOMPLETE | capture | verify-ui-escaped-rendering | API status is unspecified; if stored and rendered, UI must escape it and must not execute script |
| TC-FR01-042 | AI | security/additional | INCOMPLETE | INCOMPLETE | success | none | 200 documented success; absence of password-like extra fields is a security check because the specification does not explicitly forbid additional keys |
| TC-FR01-043 | AI | security/additional | INCOMPLETE | INCOMPLETE | capture | none | Registration role contract is unspecified; capture response and verify the created account is not privileged before classifying |
| TC-FR01-044 | AI | security/auth-boundary | NORMATIVE | VALID | success | none | 200 documented success; registration endpoint documents no JWT requirement |
| TC-FR01-045 | AI | schema/success | NORMATIVE | VALID | success | none | 200 with JSON Content-Type and parseable JSON body |
| TC-FR01-046 | AI | schema/success | NORMATIVE | VALID | success | none | message exactly equals documented text and id is numeric; additional keys are not forbidden |
| TC-FR01-047 | AI | schema/error | INCOMPLETE | INCOMPLETE | reject | none | Must reject duplicate email, but exact status, Content-Type, keys and message are unspecified |
| TC-FR01-048 | AI | state/duplicate | NORMATIVE | INCOMPLETE | success | register | First request returns 200; replay is rejected because email is now present; replay status/body unspecified |
| TC-FR01-049 | AI | state/persistence | NORMATIVE | VALID | success | login | Registration returns 200, then login returns 200 and a token/user object according to login API |
| TC-FR01-050 | AI | state/reuse | INCOMPLETE | INCOMPLETE | success | register | Email reuse after deletion is not specified; capture behavior without promoting it to a requirement |
| TC-FR01-051 | Student | state/concurrency | NORMATIVE | STUDENT-AUTHORED | external | none | Exactly one user exists for the email; one request succeeds with documented 200 schema and the competing request is rejected. The rejection status/body are unspecified. |
| TC-FR01-052 | Student | domain/password-boundary | NORMATIVE | STUDENT-AUTHORED | success | none | 200 with documented success schema because length and all required classes are satisfied and `&` is explicitly allowed. |
| TC-FR01-053 | Student | security/SEC-05 | NORMATIVE | STUDENT-AUTHORED | success | login, database-integrity-external-check | Registration returns 200; login with the exact password returns 200; database schema and unrelated users remain unchanged. |
| TC-FR01-054 | Student | security/overposting | INCOMPLETE | STUDENT-AUTHORED | capture | none | `INCOMPLETE`: capture whether the extra field is ignored or rejected; verify no existing record is overwritten and any created user's ID is not forced to `1`. No exact response oracle is claimed. |
| TC-FR01-055 | Student | state/response-integrity | NORMATIVE | STUDENT-AUTHORED | success | none | HTTP 200 schema is valid and the returned `id` identifies exactly the newly created email/name, not a pre-existing or unrelated record. |

## Harness boundary

- `TC-FR01-051` requires a real concurrent runner and is deliberately not simulated by sequential Newman requests.
- DB/UI diagnostics remain explicit external checks; collection execution alone cannot satisfy them.
- Static review does not claim any SUT request, result or evidence; execution starts only in the disposable workspace.
