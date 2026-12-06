# FR-09 Reviewed Suite (executable inventory)

Built by `api-tests/scripts/build-fr09-reviewed-suite.js` from the 51 audited AI cases and the 7 student cases.
Human verdicts are copied from `audit.md`; the two `INVALID` success oracles (035, 038) are executed as exploratory `INCOMPLETE`.

| Metric | Count |
|---|---:|
| AI-generated | 51 |
| Student-added | 7 |
| Total executable | 58 |
| Normative oracle | 41 |
| Exploratory / INCOMPLETE oracle | 17 |

| ID | Source | Audit | Oracle | Steps | Auth | Fixtures |
|---|---|---|---|---:|---|---|
| TC-FR09-001 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-002 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-003 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-004 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-005 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-006 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-007 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-008 | AI | VALID | NORMATIVE | 1 | user | coupon:inactive |
| TC-FR09-009 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-010 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-011 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-012 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-013 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-014 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-015 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-016 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-017 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-018 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-019 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-020 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-021 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-022 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-023 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-024 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-025 | AI | VALID | NORMATIVE | 1 | user | coupon:equal |
| TC-FR09-026 | AI | INCOMPLETE | INCOMPLETE | 1 | user | coupon:over |
| TC-FR09-027 | AI | INCOMPLETE | INCOMPLETE | 1 | user | coupon:pct150 |
| TC-FR09-028 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-029 | AI | VALID | NORMATIVE | 1 | none | seeded coupons |
| TC-FR09-030 | AI | VALID | NORMATIVE | 1 | malformed | seeded coupons |
| TC-FR09-031 | AI | VALID | NORMATIVE | 1 | expired | seeded coupons |
| TC-FR09-032 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-033 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-034 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-035 | AI | INVALID | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-036 | AI | VALID | NORMATIVE | 1 | user | usage:SAVE10x1(test), other-user |
| TC-FR09-037 | AI | VALID | NORMATIVE | 1 | user | usage:SAVE10x1(other), other-user |
| TC-FR09-038 | AI | INVALID | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-039 | AI | VALID | NORMATIVE | 1 | admin | seeded coupons |
| TC-FR09-040 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-041 | AI | VALID | NORMATIVE | 1 | user | usage:VIP100x1(test) |
| TC-FR09-042 | AI | VALID | NORMATIVE | 1 | user | usage:SAVE10x1(test) |
| TC-FR09-043 | AI | VALID | NORMATIVE | 1 | user | usage:VIP100x3(test) |
| TC-FR09-044 | AI | VALID | NORMATIVE | 1 | user | usage:BIGBUYx1(test) |
| TC-FR09-045 | AI | VALID | NORMATIVE | 1 | user | usage:SAVE10x1(other), other-user |
| TC-FR09-046 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-047 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-048 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-049 | AI | VALID | NORMATIVE | 1 | user | seeded coupons |
| TC-FR09-050 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-051 | AI | INCOMPLETE | INCOMPLETE | 1 | user | seeded coupons |
| TC-FR09-052 | Student | STUDENT-AUTHORED | NORMATIVE | 2 | user | seeded coupons |
| TC-FR09-053 | Student | STUDENT-AUTHORED | NORMATIVE | 3 | user | seeded coupons |
| TC-FR09-054 | Student | STUDENT-AUTHORED | NORMATIVE | 2 | user | seeded coupons |
| TC-FR09-055 | Student | STUDENT-AUTHORED | NORMATIVE | 2 | user | usage:SAVE10x1(other), other-user |
| TC-FR09-056 | Student | STUDENT-AUTHORED | NORMATIVE | 2 | bad-signature | seeded coupons |
| TC-FR09-057 | Student | STUDENT-AUTHORED | NORMATIVE | 4 | user | seeded coupons |
| TC-FR09-058 | Student | STUDENT-AUTHORED | NORMATIVE | 3 | user | coupon:yday, coupon:tmrw, coupon:today |
