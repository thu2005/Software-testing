# Stage 1 Contract — FR-17 `POST /api/admin/coupons`

**Status:** Human-reviewed 04/12/2026 — `VALID`. Exploratory constraints remain explicitly non-normative.

## Sources

- `README.md` FR-12, FR-17, SEC-02, SEC-03, and SEC-05.
- `api_specification.md` §6 and §6.4.

## Request contract

| Parameter | Location | Documented type/example | Required | Constraint oracle | Gaps |
|---|---|---|---|---|---|
| `code` | JSON body | String | Yes | Unique | Format, case normalization, whitespace and length unspecified |
| `type` | JSON body | String | Yes | One of `percent`, `fixed` | Error response unspecified |
| `discount_value` | JSON body | Number | Yes | Positive (`> 0`) | Integer-only and maximum percent are unspecified |
| `min_order_amount` | JSON body | Number | Yes | `>= 0` | Integer-only and maximum value unspecified |
| `expired_at` | JSON body | Date-like string example | Yes | Required | Exact format/time zone and future-only constraint unspecified |
| `max_uses_per_user` | JSON body | Number | Yes | `>= 1` | Integer-only and maximum value unspecified |
| `Authorization` | Header | `Bearer <JWT>` | Yes | Valid JWT with `role = admin` under FR-12/SEC-02/SEC-03 | Exact auth error schemas unspecified |

Every executed request also carries `X-Student-Id: 23120170`.

## Response oracle

The API specification shows the endpoint and request body but does not define an exact success status,
success schema, error statuses, or error schemas. These fields remain `unspecified`; observed `200` or
an observed `{message,id}` body cannot be promoted to the requirement oracle without another source.

## Security oracle

- Missing/invalid JWT must be rejected under SEC-02.
- A valid non-admin JWT must be rejected under FR-12 and SEC-03.
- SQL metacharacter checks map to SEC-05; safe UI rendering of stored `code` may be checked as a
  cross-layer exploratory SEC-04 scenario, not asserted from this API response alone.

## Lifecycle, verification, and cleanup

1. Create with `POST /api/admin/coupons`.
2. Capture an identifier only if it appears in the actual response; otherwise use a before/after list
   diff without guessing a schema.
3. Verify persistence through authenticated `GET /api/coupons`.
4. Cleanup the exact fixture using `DELETE /api/admin/coupons/:id` and verify absence.
5. For rejected creates, verify no coupon with the unique test code was added.

## Exploratory constraints

Keep cases for `percent > 100`, non-future `expired_at`, fractional numeric values, and very large
values, but mark them exploratory/`INCOMPLETE` unless a written requirement is added. These outcomes
cannot become bug reports solely because they look undesirable.

