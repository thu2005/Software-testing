# Stage 6 Human Audit — FR-17 `POST /api/admin/coupons`

**Reviewer:** Nguyễn Đoàn Xuân Thu — 23120170
**Review date:** 07/12/2026
**Scope:** 59 AI-generated cases, `TC-FR17-001` through `TC-FR17-059`
**Sources:** EShop `README.md` FR-12, FR-17, SEC-02, SEC-03, SEC-04, SEC-05; `api_specification.md` §6 / §6.4; reviewed `contract.md`

## Summary

| Verdict | Count | Meaning in this audit |
|---|---:|---|
| `VALID` | 41 | Case, setup and requirement oracle are supported and executable. |
| `INVALID` | 1 | The proposed success oracle is unsupported and must be replaced. |
| `INCOMPLETE` | 17 | Useful risk, but the specification lacks an oracle; capture only, never a bug on its own. |
| **Total** | **59** | **100% reviewed** |

`INCOMPLETE` is not an observed failure. Those cases may run for behavior capture only.

## Cross-cutting defects in the generated artifact

1. **Precondition column is copy-pasted.** Most rows say "authenticated admin; run-scoped code absent from
   GET /api/coupons", which contradicts rows that need a seeded code (007), no/invalid token (044–048), a
   non-admin user (049) or a pre-created coupon (057, 058). `Setup / usage` is the real precondition.
2. **Gating rules.** FR-17 defines no success status, success schema, error status or error schema.
   Success cases gate on: non-error (2xx) response **and** persistence verified through admin
   `GET /api/coupons`. Rejection cases gate on: non-2xx **and** no coupon with the run-scoped code added
   (compare the list before/after, not only by code). Never assert an exact status, key or message.
3. **Verification needs admin.** FR-12 requires admin + valid JWT for `/api/coupons` too, so verification
   and cleanup (`DELETE /api/admin/coupons/:id`) use the admin token, never the token under test.
4. **ID capture.** Use `id` from the response only if present; otherwise diff the coupon list. Never delete a
   seeded coupon (SAVE10, BIGBUY, VIP100, EXPIRED); case 007 must also check the seeded row is unchanged.
5. **Forged tokens (046–048).** Build them in a setup script from the disposable SUT key; never store the key
   in the collection, report or workflow.
6. **Known related defect.** Issue #65 (`BUG-FR12-001`, from another assignment) already reports that a
   normal account can create coupons. Case 049 keeps the FR-12/SEC-03 oracle; if it fails again, triage it as a
   defect of this API in this suite and reference #65, do not lower the oracle.
7. **Near-duplicates kept on purpose.** `059` overlaps with 018/019/022 on the rejection side but checks the
   whole list for collateral creation, which a code-only check can miss.

## Per-case verdicts

| ID | Verdict | Reasoning | Student correction / execution rule |
|---|---|---|---|
| TC-FR17-001 | VALID | Complete percent coupon in the API-spec shape satisfies every FR-17 field rule. | Fresh run-scoped code; success gate + GET persistence; delete by ID. |
| TC-FR17-002 | VALID | Complete fixed coupon is equally valid. | Same gate. |
| TC-FR17-003 | VALID | `code` is required. | Rejection gate and no coupon added. |
| TC-FR17-004 | VALID | `null` is not a code. | Rejection gate. |
| TC-FR17-005 | VALID | An empty string supplies no code, so the required field is not satisfied. | Rejection gate. |
| TC-FR17-006 | VALID | Contract documents `code` as a string; a number is the wrong type. | Rejection gate; use a number that is not equal to an existing code. |
| TC-FR17-007 | VALID | FR-17 says `code` is unique and SAVE10 is seeded. | Precondition in the Markdown is wrong (seeded code, not run-scoped). Reject; verify exactly one SAVE10 remains and its fields are unchanged. |
| TC-FR17-008 | INCOMPLETE | README does not say whether uniqueness is case-sensitive. | Capture only; delete the created coupon if accepted. |
| TC-FR17-009 | INCOMPLETE | Trimming/whitespace handling is unspecified. | Capture the stored code exactly; cleanup by ID. |
| TC-FR17-010 | INCOMPLETE | Allowed characters in `code` are unspecified. | Capture only. |
| TC-FR17-011 | INCOMPLETE | No maximum code length is documented. | Capture only; do not open a bug from accept/reject. |
| TC-FR17-012 | VALID | `type` is required. | Rejection gate. |
| TC-FR17-013 | VALID | `null` is not `percent` or `fixed`. | Rejection gate. |
| TC-FR17-014 | VALID | Only `percent` and `fixed` are allowed. | Rejection gate. |
| TC-FR17-015 | VALID | A number is not one of the two allowed values. | Rejection gate. |
| TC-FR17-016 | INCOMPLETE | Case sensitivity of `type` is unspecified. | Capture only; clean if created. |
| TC-FR17-017 | VALID | `discount_value` is required. | Rejection gate. |
| TC-FR17-018 | VALID | `discount_value` must be positive; 0 is not. | Rejection gate. |
| TC-FR17-019 | VALID | Negative is not positive. | Rejection gate. |
| TC-FR17-020 | VALID | 1 is positive; with all other fields valid the create must be accepted. | Use `fixed` or `percent` explicitly; success gate. |
| TC-FR17-021 | VALID | `null` is not a positive number. | Rejection gate. |
| TC-FR17-022 | VALID | API spec documents a number; `abc` is not. | Rejection gate. |
| TC-FR17-023 | INCOMPLETE | Numeric-string coercion is not documented. | Capture accept/reject and the stored type. |
| TC-FR17-024 | INCOMPLETE | 0.5 is positive but integer-only vs decimal is unspecified, so neither outcome is a defect. | Capture the stored value only. |
| TC-FR17-025 | VALID | 100 is positive and no maximum percent is documented, so it must be accepted. | Use `percent`; success gate. |
| TC-FR17-026 | INCOMPLETE | A percent above 100 has no documented rule. | Exploratory only. |
| TC-FR17-027 | VALID | `min_order_amount` is required. | Rejection gate. |
| TC-FR17-028 | VALID | `>= 0` makes 0 the exact valid boundary. | Success gate; verify the stored value is 0 (not coerced to null). |
| TC-FR17-029 | VALID | -1 violates `>= 0`. | Rejection gate. |
| TC-FR17-030 | VALID | `null` is not a number `>= 0`. | Rejection gate. |
| TC-FR17-031 | VALID | `abc` is not a number. | Rejection gate. |
| TC-FR17-032 | VALID | `max_uses_per_user` is required. | Rejection gate. |
| TC-FR17-033 | VALID | 0 violates `>= 1`. | Rejection gate. |
| TC-FR17-034 | VALID | -1 violates `>= 1`. | Rejection gate. |
| TC-FR17-035 | VALID | 1 is the exact lower boundary. | Success gate; GET shows 1. |
| TC-FR17-036 | VALID | `null` is not a number `>= 1`. | Rejection gate. |
| TC-FR17-037 | VALID | `abc` is not a number. | Rejection gate. |
| TC-FR17-038 | INCOMPLETE | 1.5 satisfies `>= 1`, but integer-only is unspecified. | Capture accept/reject and the stored value. |
| TC-FR17-039 | VALID | `expired_at` is required. | Rejection gate. |
| TC-FR17-040 | VALID | `null` is not a provided date. | Rejection gate. |
| TC-FR17-041 | INCOMPLETE | Date validation rules are not documented. | Capture only. |
| TC-FR17-042 | INCOMPLETE | A future-only constraint is not documented. | Exploratory; never a bug on its own. |
| TC-FR17-043 | INCOMPLETE | Accepted date-time formats and time zone handling are unspecified. | Capture the stored value; see student case `TC-FR17-061` for date-only round trip. |
| TC-FR17-044 | VALID | SEC-02 and FR-12 require a valid JWT. | Rejection gate; verify no coupon added. |
| TC-FR17-045 | VALID | A malformed token is not valid. | Rejection gate. |
| TC-FR17-046 | VALID | An expired token is not valid. | Rejection gate; token from the setup script. |
| TC-FR17-047 | VALID | A token with a bad signature is not valid. | Rejection gate. |
| TC-FR17-048 | VALID | An unsigned `alg: none` token is not valid. | Rejection gate. |
| TC-FR17-049 | VALID | FR-12 and SEC-03 require `role = admin` in the token. | Precondition: run-scoped normal user. Rejection gate; reference #65 if it fails. |
| TC-FR17-050 | INVALID | "Non-error response required" is unsupported: the allowed characters of `code` are unspecified, so rejecting a code with SQL metacharacters is also defensible. SEC-05 only requires the value to stay data. | Change status oracle to `INCOMPLETE`. Gate only on integrity: coupons/coupon_usage/users tables and schema unchanged; if accepted, the code is stored verbatim; delete by ID. |
| TC-FR17-051 | VALID | The `type` is not `percent`/`fixed`, so rejection is required, and SEC-05 requires the payload to remain data. | Rejection gate; tables and schema unchanged. |
| TC-FR17-052 | INCOMPLETE | SEC-04 is a UI-rendering requirement; the API cannot prove escaping. | Capture API behavior; the verdict needs real UI evidence (admin coupon list). |
| TC-FR17-053 | INCOMPLETE | Extra fields such as `is_active` are undocumented. | Capture whether it is honored or ignored; do not report a bug. |
| TC-FR17-054 | VALID | Admin "view" requirement: the stored coupon must be listed with the submitted values. | Compare `expired_at` as the same calendar date, since format normalization is unspecified; numbers and `type` exactly. |
| TC-FR17-055 | INCOMPLETE | Error body, Content-Type and keys are unspecified. | Capture as non-gating evidence. |
| TC-FR17-056 | INCOMPLETE | Success status/body are unspecified. | Capture content type, keys, whether `id` exists; observation only. |
| TC-FR17-057 | VALID | A second create with the same code must be rejected (unique). | Pre-create via the API; verify exactly one coupon with that code. |
| TC-FR17-058 | INCOMPLETE | Whether a deleted code becomes available again is not specified (soft delete is possible). | Capture only; delete anything created. Mirrors the FR-01 re-registration decision. |
| TC-FR17-059 | VALID | Invalid `discount_value` must reject, and a rejected create must leave no side effect. | Compare the full coupon list before and after, not only by the submitted code. |

## Required corrections before collection generation

1. Regenerate preconditions from `Setup / usage` per row; drop the copy-pasted precondition text.
2. Reclassify `TC-FR17-050` and `TC-FR17-058` as exploratory `INCOMPLETE`; the first audit verdict
   (`INVALID`) is kept in this file and must not be overwritten.
3. Put an explicit valid base payload for each case into the JSON data so that every invalid case differs from it
   by exactly one field.
4. Verification and cleanup run with the admin token only; define the fixture manifest (created IDs, seeded
   coupon checksum) before the first create.
