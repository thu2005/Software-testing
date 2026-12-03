# M1 Scope and Traceability

## Selected APIs

| Pool | Requirement | Canonical endpoint | Primary requirement source | Selection status |
|---|---|---|---|---|
| A | FR-01 Account Registration | `POST /api/register` | `README.md` FR-01; `api_specification.md` §1.1 | Selected by student |
| B | FR-09 Discount Coupons | `POST /api/apply-coupon` | `README.md` FR-09; `api_specification.md` §5.1 | Selected by student |
| C | FR-17 Admin Coupon Management | `POST /api/admin/coupons` | `README.md` FR-12/FR-17; `api_specification.md` §6/§6.4 | Selected by student |

## Group uniqueness

**CONFIRMED BY STUDENT — 04/12/2026.** The selected combination FR-01 + FR-09 + FR-17 does not
duplicate another group member's three-API selection.

## Contract source precedence

1. `CSC13003-eshop/README.md` defines business and security requirements.
2. `CSC13003-eshop/api_specification.md` defines available endpoint paths and documented wire examples.
3. `backend/server.js` is used only to prepare isolated fixtures and diagnose observed execution. It
   does not replace the expected requirement oracle.
4. Missing status codes, error schemas, field formats, and extra constraints remain `unspecified` or
   `INCOMPLETE`; observed behavior is recorded separately.

## Known specification gaps to retain

- FR-01 requires password confirmation, while the API contract documents only `name`, `email`, and
  `password`; no confirmation field name is specified.
- FR-09 requires a valid JWT (C4), while the API specification for `POST /api/apply-coupon` does not
  document its Authorization header or define how body `user_id` must relate to the token identity.
- FR-17 defines value constraints but does not specify integer-only numeric fields, a maximum percent,
  a future-only `expired_at`, exact error statuses, or error schemas.

