# FR-17 Generation Stages

## Stage 1 — Parse specification

Reviewed contract: `contract.md`. Six required body fields, admin-only access, and verification through
`GET /api/coupons` with cleanup through `DELETE /api/admin/coupons/:id`. Success/error statuses and schemas are unspecified.

## Stage 2 — Domain partitions

- `code`: 10, `type`: 6, `discount_value`: 10
- `min_order_amount`: 5, `max_uses_per_user`: 7, `expired_at`: 5

Each field has missing / null / wrong-type / boundary / valid partitions; undocumented constraints are exploratory.

## Stage 3 — Security mapping

- SEC-01 N/A; SEC-06/07 N/A.
- SEC-02: missing, malformed, expired, tampered and `alg: none` tokens must be rejected.
- SEC-03/FR-12: a valid non-admin JWT must be rejected.
- SEC-05: SQL metacharacters in `code`/`type` must stay data and leave tables intact.
- SEC-04: stored XSS-shaped `code` is cross-layer; the API case is `INCOMPLETE` until UI evidence exists.

## Stage 4 — Schema / persistence oracle

Success is verified by reading the coupon back from `GET /api/coupons` and comparing all six submitted fields. Success and
error body shapes are capture-only because the specification omits them.

## Stage 5 — State and lifecycle

Duplicate create, create → delete → recreate, and no side effect from a rejected create (list count unchanged).

## Inventory

| Stage | Count |
|---|---:|
| Stage 2 — Domain partitions | 43 |
| Stage 3 — Security/auth | 10 |
| Stage 4 — Schema | 3 |
| Stage 5 — State | 3 |
| **Total AI-generated** | **59** |

Normative: 43; exploratory/`INCOMPLETE`: 16.

## Later stages (completed after this generation snapshot)

- Stage 6: audit of the 59 AI-generated rows is recorded in `audit.md`.
- Stage 7: 6 added cases are recorded in `student-added.md`.
- Execution (M4): 65 cases run; results in `newman/reports/fr17/` and the workbook.
