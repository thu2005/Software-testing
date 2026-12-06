# FR-09 Generation Stages

## Stage 1 — Parse specification

The reviewed contract is in `contract.md`. Normative inputs are coupon `code`, `total_amount`,
the authenticated identity required by C4/SEC-02, and the per-user usage state required by C5. The API
example includes body `user_id`, but FR-09 makes the logged-in JWT user authoritative. Success contains
`discount_amount` and `final_amount`; exact success/error statuses and error schemas are otherwise unspecified.

## Stage 2 — Domain partitions

- `code`: 12 cases covering C1/C2 plus normalization gaps.
- `total_amount`: 15 cases covering C3, both formulas, types, and undocumented caps.
- `user_id`: 3 contract/type-gap cases; identity spoofing is handled in Stage 3.

## Stage 3 — Security mapping

- SEC-01: N/A; this endpoint handles no password.
- SEC-02: applicable through C4; missing, malformed, and expired JWTs must be rejected.
- SEC-03: N/A; apply-coupon is not an admin API.
- SEC-04: cross-layer only; an XSS-shaped code needs UI rendering evidence, not an API-only verdict.
- SEC-05: applicable; SQL metacharacters must remain data and leave coupon/usage tables intact.
- SEC-06: N/A; no profile role update occurs.
- SEC-07: N/A; no OTP occurs.

Additional security cases bind C5 to the JWT identity and test body `user_id` spoofing in both directions.

## Stage 4 — Schema oracle

Success cases require JSON and numeric `discount_amount`/`final_amount`, then independently check the
documented percent and fixed formulas. Error shape remains `INCOMPLETE`; only requirement-backed rejection gates.

## Stage 5 — State and usage lifecycle

C5 covers zero, max−1, max, above-max, other-coupon, and other-user usage. Setup must record usage through
authenticated `POST /api/coupon-usage` or a disclosed isolated fixture. Apply itself only reads the current
count; whether it records usage is not a requirement oracle.

## Inventory

| Stage | Count |
|---|---:|
| Stage 2 — Domain partitions | 30 |
| Stage 3 — Security/auth/identity | 11 |
| Stage 4 — Schema | 3 |
| Stage 5 — Usage lifecycle | 7 |
| **Total AI-generated** | **51** |

## Pending stages

- Stage 6: student audits all 51 rows as VALID, INVALID, or INCOMPLETE and supplies corrections.
- Stage 7: student adds at least five genuinely new cases with “Why AI missed this”.
- Collection/execution: blocked on those human-owned stages; no result or bug claim exists yet.
