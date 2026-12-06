# Stage 6 Human Audit — FR-01 `POST /api/register`

**Reviewer:** Nguyễn Đoàn Xuân Thu — 23120170  
**Review date:** 05/12/2026  
**Scope:** 50 AI-generated cases, `TC-FR01-001` through `TC-FR01-050`  
**Sources:** EShop `README.md` FR-01 and SEC-01–SEC-07; `api_specification.md` §1.1–1.2; reviewed `contract.md`

## Summary

| Verdict | Count | Meaning in this audit |
|---|---:|---|
| `VALID` | 33 | The case, setup and requirement oracle are supported and executable. |
| `INVALID` | 3 | The proposed success/rejection oracle is unsupported and must be replaced. |
| `INCOMPLETE` | 14 | The risk is useful, but the specification lacks an oracle or the artifact needs an explicit correction before execution. |
| **Total** | **50** | **100% reviewed** |

`INCOMPLETE` is not an observed failure. These cases may execute for behavior capture, but an
undocumented result must not be reported as a defect.

## Per-case verdicts

| ID | Verdict | Reasoning | Student correction / execution rule |
|---|---|---|---|
| TC-FR01-001 | VALID | Valid documented request and success schema. | None. |
| TC-FR01-002 | VALID | Empty text does not provide the required full name; exact error response remains unspecified. | Assert rejection and no created user; do not assert a specific error status/body. |
| TC-FR01-003 | VALID | `name` is required by FR-01. | Assert rejection and no created user; status/body unspecified. |
| TC-FR01-004 | VALID | `null` does not provide the required full name. | Assert rejection and no created user; status/body unspecified. |
| TC-FR01-005 | VALID | A numeric value is not the documented string/full-name input. | Assert rejection and no created user; status/body unspecified. |
| TC-FR01-006 | INCOMPLETE | FR-01 defines no maximum name length. | Keep exploratory; capture behavior only and do not open a bug from acceptance/rejection alone. |
| TC-FR01-007 | INVALID | “Not forbidden” is not enough to require HTTP 200; the allowed name character set is unspecified. | Change oracle to `INCOMPLETE`, clear status 200, capture behavior only. Unicode support may be recommended but is not a documented pass/fail oracle. |
| TC-FR01-008 | VALID | Spaces alone do not constitute the required full name. | Assert rejection and no created user; exact error response unspecified. |
| TC-FR01-009 | INCOMPLETE | Allowed punctuation in names is not specified. | Keep exploratory and capture behavior only. |
| TC-FR01-010 | VALID | An empty email is not a valid `user@domain.com` email. | Assert rejection/no user; exact error response unspecified. |
| TC-FR01-011 | VALID | Email is required. | Assert rejection/no user; exact error response unspecified. |
| TC-FR01-012 | VALID | `null` is not a valid email. | Assert rejection/no user; exact error response unspecified. |
| TC-FR01-013 | VALID | A number is not the documented email string. | Assert rejection/no user; exact error response unspecified. |
| TC-FR01-014 | VALID | Missing `@` violates the documented format. | None. |
| TC-FR01-015 | VALID | Missing domain violates the documented format. | None. |
| TC-FR01-016 | VALID | `user@domain` does not match the documented `user@domain.com` form. | None. |
| TC-FR01-017 | INVALID | Trimming/normalization is unspecified; the system could trim then validate or reject. | Change oracle to `INCOMPLETE`; capture whether trimming occurs and whether the persisted identity is normalized. |
| TC-FR01-018 | INVALID | Trimming/normalization is unspecified; mandatory rejection is unsupported. | Change oracle to `INCOMPLETE`; capture whether trimming occurs and whether the persisted identity is normalized. |
| TC-FR01-019 | INCOMPLETE | No maximum email length is documented. | Keep exploratory; do not infer a 254/320-character product rule. |
| TC-FR01-020 | VALID | FR-01 explicitly requires email uniqueness. | Assert rejection and exactly one user for the email; exact status/body unspecified. |
| TC-FR01-021 | INCOMPLETE | Email case-normalization and case-sensitive uniqueness are unspecified. | Keep exploratory; record both response and persisted identity/count. |
| TC-FR01-022 | INCOMPLETE | Plus-address canonicalization is not required. | Keep exploratory; acceptance of a distinct literal address is not a defect by itself. |
| TC-FR01-023 | VALID | Empty password violates all documented strength requirements. | None. |
| TC-FR01-024 | VALID | Password is required. | None. |
| TC-FR01-025 | VALID | `null` cannot satisfy the password rules. | None. |
| TC-FR01-026 | VALID | Numeric input is not the documented password string and cannot satisfy character-class rules. | None. |
| TC-FR01-027 | VALID | Fewer than eight characters violates FR-01. | None. |
| TC-FR01-028 | VALID | Missing uppercase violates FR-01. | None. |
| TC-FR01-029 | VALID | Missing lowercase violates FR-01. | None. |
| TC-FR01-030 | VALID | Missing digit violates FR-01. | None. |
| TC-FR01-031 | VALID | Missing a documented special character violates FR-01. | None. |
| TC-FR01-032 | VALID | `#` does not satisfy the enumerated special-character set `@ $ ! % * ? &`. | Assert rejection/no user; do not prescribe an error code. |
| TC-FR01-033 | VALID | Eight characters with all required classes is the exact documented success boundary. | None. |
| TC-FR01-034 | VALID | Eight spaces fail uppercase/lowercase/digit/special requirements. | None. |
| TC-FR01-035 | INCOMPLETE | No maximum password length is documented. | Keep exploratory; capture behavior without treating rejection as a defect. |
| TC-FR01-036 | INCOMPLETE | README requires confirmation, but the API wire-field name is absent. | Keep exploratory; a guessed `confirmPassword` field cannot provide a normative oracle. |
| TC-FR01-037 | INCOMPLETE | The mismatch rule exists, but the request field name is guessed. | Keep the contract gap visible; do not report backend acceptance as a defect until the wire contract is defined. |
| TC-FR01-038 | VALID | SEC-01 directly forbids plaintext password storage. | Run only against the isolated database; disclose the diagnostic method and never expose the stored hash in reports. |
| TC-FR01-039 | VALID | SEC-05 requires SQL input to remain data and not affect query structure/other records. | Gate on database integrity, not on a particular transport status. |
| TC-FR01-040 | VALID | SEC-05 supports checking that SQL metacharacters in `name` do not alter schema. | Literal-name acceptance is not itself a failure. |
| TC-FR01-041 | INCOMPLETE | SEC-04 is a UI-rendering requirement; Newman alone cannot prove safe rendering. | Capture API behavior separately; require real UI verification before a SEC-04 verdict. |
| TC-FR01-042 | INCOMPLETE | Success status/schema is documented, but the spec does not explicitly define a closed schema or forbid additional keys. | Keep status/schema assertions normative; treat password-field absence as a separate non-gating security observation unless another requirement is cited. |
| TC-FR01-043 | INCOMPLETE | Registration role/mass-assignment behavior is unspecified and SEC-06 applies to profile update. | Verify the created account is not privileged, but do not label this SEC-06 or claim a defect without a supported authorization invariant. |
| TC-FR01-044 | VALID | Registration is documented before the authenticated-user API section and has no JWT precondition. | Assert no Authorization header and documented success. |
| TC-FR01-045 | VALID | The documented response is a JSON object; JSON content type and parseability are appropriate schema checks. | None. |
| TC-FR01-046 | VALID | Exact success message and numeric `id` are documented. | Permit extra keys because the schema is not declared closed. |
| TC-FR01-047 | INCOMPLETE | Duplicate rejection is normative, but the error status, content type, keys and message are unspecified. | Gate only on rejection and no second user; capture the error shape as non-gating evidence. |
| TC-FR01-048 | INCOMPLETE | The intended oracle is valid, but generated Markdown says `INCOMPLETE / capture only` while JSON marks the case `NORMATIVE`. | Fix the renderer/output to show: first request `200`; replay must reject; replay status/body unspecified. Keep the JSON oracle normative. |
| TC-FR01-049 | VALID | Registration persistence can be verified through the documented login API and its 200 token/user response. | Ensure login identity matches the newly registered email before cleanup. |
| TC-FR01-050 | INCOMPLETE | Re-registration after administrative deletion is not specified. | Keep exploratory; capture behavior only and clean any re-created user. |

## Required corrections before collection generation

1. Reclassify `TC-FR01-007`, `TC-FR01-017`, and `TC-FR01-018` as exploratory
   `INCOMPLETE` cases with no required HTTP 200/rejection outcome.
2. Fix the Markdown status rendering for `TC-FR01-048`; its normative invariant is first request
   succeeds, replay is rejected, and the replay's exact status/body remain unspecified.
3. Preserve the other eleven specification-gap cases as non-defect-generating exploratory checks.
4. Regenerate Markdown and JSON from one source, then verify audit decisions remain traceable instead
   of overwriting this review.

