# Stage 1 Contract — FR-09 `POST /api/apply-coupon`

**Status:** Human-reviewed 04/12/2026 — `VALID` after clarifying the source of the usage lifecycle.

## Sources

- `README.md` FR-09 and SEC-02.
- `api_specification.md` §5.1.

## Request contract

| Parameter | Location | Documented type/example | Required | Constraint oracle | Gaps |
|---|---|---|---|---|---|
| `code` | JSON body | Coupon-code string | Yes | Coupon exists and `is_active = 1` (C1); current date is before `expired_at` (C2) | Case/whitespace normalization unspecified |
| `total_amount` | JSON body | Number | Yes | Must be `>= min_order_amount` (C3); used in documented formula | Numeric type/range and trust boundary unspecified |
| `user_id` | JSON body | Numeric ID example | Documented in API example | Usage count for the user must be below `max_uses_per_user` (C5) | Relation to JWT identity and missing-value behavior unspecified |
| `Authorization` | Header | `Bearer <JWT>` required by FR-09 C4/SEC-02 | Yes by requirement | Valid logged-in user token (C4) | The endpoint section of API spec omits this header |

Every executed request also carries `X-Student-Id: 23120170`.

## Preconditions and business oracle

All five conditions must hold:

1. C1 — active coupon exists.
2. C2 — coupon is not expired.
3. C3 — `total_amount >= min_order_amount`, including equality.
4. C4 — a valid JWT represents a logged-in user.
5. C5 — that user's recorded usage count is below `max_uses_per_user`.

## Calculation and response oracle

| Coupon type | Required calculation |
|---|---|
| `percent` | `discount_amount = total_amount × discount_value / 100` |
| `fixed` | `discount_amount = discount_value` |
| Both | `final_amount = total_amount - discount_amount` |

The API spec states that a successful JSON response contains `discount_amount` and `final_amount`.
Exact success status, other required keys, error statuses, and error schemas are unspecified. A rule
preventing negative `final_amount` is also unspecified and must remain exploratory/`INCOMPLETE`.

## Usage lifecycle

The requirements define C5 as a pre-existing per-user usage count but do not specify which API writes
that count. Source inspection for fixture preparation shows that `POST /api/apply-coupon` reads usage,
while authenticated `POST /api/coupon-usage` records it after checkout. Treat this as implementation
knowledge for setup/diagnosis, not as a requirement oracle. C5 cases must seed the intended usage count
through that endpoint or an explicitly disclosed fixture inside the isolated database. Snapshot/count
usage before and after; do not assert that apply increments usage unless a written requirement is added.

## Security mismatch and spoofing

FR-09 C4 and SEC-02 remain the normative oracle even though the route implementation may omit auth.
Run missing/malformed/expired JWT cases and compare body `user_id` with token identity. The exact
identity-binding response is incompletely specified, but accepting an unauthenticated protected action
can be triaged against C4 after reproduction. Actual behavior must not weaken expected behavior.

## Side effects and cleanup

- The requirement does not state that apply itself creates usage; do not invent that side-effect oracle.
- Coupon/user/usage fixtures need unique IDs and a cleanup manifest.
- Delete only fixtures created inside the disposable database. Never alter the original database.

