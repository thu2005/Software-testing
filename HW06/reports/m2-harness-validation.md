# M2 FR-01 Harness Validation — 05/12/2026

**Scope:** static validation was followed by disposable execution on 06/12/2026. Human harness review
and corrections were preserved; execution details are in `m2-run-manifest.md`.

## Inventory

| Check | Result |
|---|---|
| Combined cases | PASS — 55 |
| AI-generated cases | PASS — 50 |
| Student-added cases | PASS — 5 |
| Sequential/unique IDs | PASS — `TC-FR01-001` through `TC-FR01-055` |
| Unique risk labels | PASS — 55/55 |
| Preserved human verdicts | PASS — 33 `VALID`, 3 `INVALID`, 14 `INCOMPLETE` |
| Student-case verdict handling | PASS — kept as `STUDENT-AUTHORED`; AI assigned no verdict |
| Actual/evidence/bug fields | PASS — empty for all 55 cases |

## Corrections applied from `audit.md`

- `TC-FR01-007`, `017`, and `018` retain human verdict `INVALID` while their executable oracle is
  corrected to exploratory `INCOMPLETE`, with no required HTTP outcome.
- `TC-FR01-048` retains human verdict `INCOMPLETE`; its Markdown status now states that the first
  request returns 200, replay must reject, and replay status/body are unspecified.
- `TC-FR01-047` gates duplicate rejection while treating the undocumented error schema as non-gating.
- Every other human verdict, reasoning and student correction is copied without re-audit.

## Collection checks

| Check | Result |
|---|---|
| JSON parse | PASS |
| Declared schema | Postman Collection v2.1 |
| Requests | 11 deterministic setup/target/verification/cleanup requests |
| Script syntax | PASS — 22 script blocks parsed by Node's JavaScript parser |
| Student header | Collection-level `X-Student-Id: 23120170` injection and assertion present |
| Credentials | Placeholder environment variables only; no password/JWT embedded |
| Cleanup | Returned ID is preferred; admin lookup supplies a safe email-based fallback before deletion; canonical identity absence is verified |
| Unsupported capability handling | Explicit failure for external concurrency and pending DB/UI evidence; no silent pass |

The Postman SDK package was unavailable in the local global Node modules, so no SDK-backed schema
validation is claimed. The collection was validated structurally by the repository builder. Import/run
validation is intentionally deferred until the disposable execution stage.

## Human review corrections

- `TC-FR01-042` records response key names and possible sensitive-key names without logging values or
  promoting the observation to a normative failure.
- `TC-FR01-045` now asserts JSON `Content-Type`; `TC-FR01-049` asserts a non-empty JWT token.
- `TC-FR01-047` captures status, error `Content-Type` and top-level keys without inventing a schema.
- `TC-FR01-007/017/018/021` record the persisted identity when one exists so Unicode, trimming and
  case-normalization behavior can actually be reviewed.
- `TC-FR01-043/054` no longer pass merely because the expected user lookup returned nothing after a
  successful registration.
- Cleanup falls back from a missing/incorrect returned ID to the run-scoped email, excludes the seed
  fixture, and performs canonical absence verification. `TC-FR01-050` resolves its first ID before the
  delete/re-register transition.

## Harness flow

1. Login as the isolated admin support account.
2. Conditionally seed a duplicate/canonicalization fixture.
3. Execute the target registration or explicitly flag an external-only concurrency case.
4. Resolve the initial identity before the delete/re-register transition when needed.
5. Conditionally delete-before-re-register, replay, or log in.
6. Verify admin-visible identity/role and resolve a cleanup fallback ID.
7. Delete target/seed IDs and verify canonical identities are absent.

## Review boundaries

- `TC-FR01-051` needs a real concurrent request runner; sequential Newman is not presented as equivalent.
- SEC-01 storage, SEC-04 UI rendering and database-integrity checks need evidence adapters outside the
  black-box collection. Their data rows set `externalEvidenceReady: false`, so a run cannot silently pass.
- `api-tests/scripts/run-fr01-concurrency.js`, `api-tests/scripts/fr01-db-evidence.js` and
  `reports/fr01-external-evidence-guide.md` are prepared but have not been executed.
- The prepared adapters and Newman suite were later executed only in the disposable M2 workspace.
- Final cleanup left zero non-seed users; the original database hash remained unchanged.
- A real run exposed and corrected one `TC-FR01-048` multi-ID cleanup defect before final evidence capture.
