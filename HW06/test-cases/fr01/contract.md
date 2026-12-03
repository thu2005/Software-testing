# Stage 1 Contract — FR-01 `POST /api/register`

**Status:** Human-reviewed 04/12/2026 — `VALID`. The specification gaps below remain intentional.

## Sources

- `README.md` FR-01 and SEC-01.
- `api_specification.md` §1.1.

## Request contract

| Parameter | Location | Documented type/example | Required | Constraint oracle | Gaps |
|---|---|---|---|---|---|
| `name` | JSON body | String example | Yes (FR-01) | Full name must be provided | Empty/length/character rules unspecified |
| `email` | JSON body | String example | Yes (FR-01) | Valid format and unique in the system | Normalization/case rules and exact error response unspecified |
| `password` | JSON body | String example | Yes (FR-01) | At least 8 characters, at least one uppercase letter, one lowercase letter, one digit, and one of the documented special characters `@`, `$`, `!`, `%`, `*`, `?`, `&` | Maximum length and whether other special characters are accepted are unspecified |
| Password confirmation | Form/business requirement | Unspecified | Required by README form requirement | Must match password | API spec omits the field and gives no wire name; do not invent `confirmPassword` or another name |

## Authentication and preconditions

- Registration is documented as public; no Authorization header is specified.
- A valid success case needs an email not already stored.
- Every executed request must additionally carry `X-Student-Id: 23120170` for HW06 evidence.

## Response oracle

| Outcome | Status | Body/schema |
|---|---|---|
| Successful registration | `200` | JSON object exactly documented with string `message` equal to `User registered successfully` and numeric `id` |
| Invalid input | `unspecified` | Status and error schema are not documented |
| Duplicate email | `unspecified` | Requirement says email is unique, but failure status/body are not documented |

## Side effects, verification, and cleanup

- Success creates one user record. Verify through a supported authenticated user/admin API where
  possible; a passing status alone is insufficient.
- Capture the returned `id`. Cleanup may call `DELETE /api/admin/users/:id` with an admin token in the
  isolated database, then verify absence. The cleanup endpoint is support setup/teardown, not FR-01.
- SEC-01 requires that the stored password is not plaintext. A black-box API assertion needs a safe
  observable such as an admin/user response that must not expose `password`; direct database inspection,
  if used, is isolated diagnostic evidence and must be disclosed.

## Confirm-password decision for API-layer testing

Normative API cases use only the documented wire fields `name`, `email`, and `password`. Cases sending
a guessed confirmation field or mismatching guessed values are exploratory and have an `INCOMPLETE`
oracle until the API contract names that field. The README/API mismatch must be reported as a contract
gap, not silently removed and not automatically treated as a backend defect.

