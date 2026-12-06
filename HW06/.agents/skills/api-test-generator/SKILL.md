---
name: api-test-generator
description: >
  Generates a complete API test suite (TC-* Markdown table + *-cases.json data file)
  for a given endpoint using a step-by-step technique: domain partitions → security
  rules (SEC-01–07) → schema oracle → state transitions → audit → extend.
  Use this skill whenever you need to author ≥ 35 AI-generated test cases for a new
  API endpoint in the HW06 pipeline (or any black-box REST API testing task).
---

# API Test Generator — Skill Instructions

Student: **Nguyễn Đoàn Xuân Thu — 23120170**.

## When to Activate

Activate this skill when:
- You need to generate ≥ 35 black-box test cases for a REST API endpoint.
- You need to produce both a human-readable `ai-generated.md` table AND a
  machine-readable `*-cases.json` data file for Newman.
- You want to ensure coverage across all four HW06 dimensions: domain partitions,
  security (SEC-01–07), schema validation, and state transitions.

Run this pipeline for three selected APIs: one from Pool A, one from Pool B,
and one from Pool C. Do not generate all three suites from one generic prompt.

## Reference files

- API contract: `CSC13003-eshop/api_specification.md`
- FR and SEC requirements: `CSC13003-eshop/README.md`
- Design diagram: `diagrams/test-generator.png` (self-drawn, see §7 / §11)
- Editable diagram source: `diagrams/test-generator.drawio`
- Pseudocode reference: `reports/test-generator-design.md`

The diagram must be designed and drawn by the student. This skill may review
the design or pseudocode, but must not generate the submitted diagram.

---

## 7-Stage Pipeline (run each stage in order, one prompt at a time)

### Stage 1 — `parse_spec`: Read the endpoint contract

**Prompt pattern:**
> "Given `api_specification.md` and the matching requirement in `README.md`,
> extract the full contract for `{METHOD} {path}`: list every request parameter
> (name, type, required, constraints), auth/role requirement, preconditions,
> success response (HTTP status + body schema), documented error responses,
> side effects, and cleanup. Mark absent details as `unspecified`; do not invent
> a status code or schema. Present the result as a structured table."

**Output to capture:** Parameter table + schemas → kept in context for Stage 2–5.

Keep `Expected (requirement)` separate from `Actual (execution)`. A known SUT
bug never becomes the expected oracle.

---

### Stage 2 — `partition_param`: Domain-partition every parameter

Apply these partitions per parameter type. Run one prompt per parameter.

**String/text parameters** (name, category name, shipping_address…):
| Partition | Representative value |
|-----------|----------------------|
| valid | `"Nguyễn Văn A"` |
| empty string | `""` |
| missing field | *(omit key from body)* |
| null | `null` |
| wrong type | `12345` |
| very long (300+ chars) | `"a" * 300` |
| unicode | `"Đồng hồ thông minh 智能手表"` |
| whitespace-only | `"   "` |
| special chars | `"!@#$%^&*()"` |
| SQL meta | `"'; DROP TABLE t; --"` |
| XSS | `"<script>alert(1)</script>"` |

**Email parameters:**
| Partition | Value |
|-----------|-------|
| valid | `"user@example.com"` |
| no @ | `"userexample.com"` |
| no domain | `"user@"` |
| no TLD | `"user@domain"` |
| leading space | `" user@example.com"` |
| duplicate | same email used in prior registration |
| very long (320+) | `"a"*310 + "@test.com"` |

**Password parameters:**
| Partition | Value |
|-----------|-------|
| valid (complexity met) | `"Password123!"` |
| too short (<8) | `"Aa1!"` |
| no uppercase | `"password1!"` |
| no digit | `"Password!"` |
| no special char | `"Password1"` |
| only spaces | `"        "` |
| very long (500+) | `"A"*500` |

**Numeric parameters** (total_amount, price…):
`positive` / `zero` / `negative` / `missing` / `null` / `non-numeric string` /
`float` / `huge (10^12)` / `boundary (1)`.

**Identifier parameters:**
`existing own ID` / `existing other-user ID` / `non-existent ID` / `zero` /
`negative` / `float` / `non-numeric` / `very large ID`.

**Prompt pattern:**
> "For the `{param_name}` parameter of `{METHOD} {path}`, generate one test case
> per applicable partition: {partition list}. For each, state preconditions,
> input value, expected HTTP status/body supported by the requirements, schema
> assertions, cleanup, and TC ID starting at `TC-{FR}-{seq:03d}`. Do not infer
> actual behavior before execution."

Avoid padding the total with duplicate cases or an unnecessary Cartesian
product. Every row must test a distinct risk or interaction.

---

### Stage 3 — `security_cases`: Apply SEC-01 → SEC-07

Use the EShop requirement definitions exactly:

| ID | Requirement |
|---|---|
| SEC-01 | Passwords must not be stored in plaintext. |
| SEC-02 | Protected APIs require a valid JWT. |
| SEC-03 | Admin APIs must verify `role = 'admin'`, not only token presence. |
| SEC-04 | User-controlled data rendered by the UI must be escaped; unsafe `innerHTML` is forbidden. |
| SEC-05 | Database queries must use parameterized queries, not string concatenation. |
| SEC-06 | Profile update must not allow the client to change `role`. |
| SEC-07 | Reset OTP needs at least six digits of entropy, expiry, and one-time use. |

Run as a **single prompt** after the partition cases are done.

**Prompt pattern:**
> "Map SEC-01 through SEC-07 to `{METHOD} {path}` using their exact EShop
> definitions. Generate executable cases for every applicable rule and mark
> non-applicable rules `N/A` with a reason. Also consider missing/malformed/
> expired JWT, wrong role, SQL metacharacters, XSS storage/reflection, mass
> assignment, ownership/IDOR, sensitive-data disclosure, and replay where
> relevant. Label additional checks separately instead of assigning them the
> wrong SEC number."

---

### Stage 4 — `schema_cases`: Schema oracle validation

**Prompt pattern:**
> "Generate test cases that assert the documented response schema for
> `{METHOD} {path}`: status, `Content-Type`, required keys, types, nullability,
> array item shape, error shape, and absence of sensitive fields. If the
> specification does not define a field or error schema, mark that oracle
> `INCOMPLETE` rather than inventing it."

---

### Stage 5 — `state_cases`: Model state transitions (if applicable)

Only if the endpoint creates/modifies a resource with a defined lifecycle.

**Prompt pattern:**
> "Model the state machine for `{resource}` around `{METHOD} {path}`. Generate
> one test per documented legal transition and relevant illegal transition,
> including replay, duplicate action, terminal states, cross-user access,
> verification request, and cleanup. Cite the requirement for each expected
> result."

For a stateless endpoint, record this stage as `N/A` with justification; do not
create fake transitions merely to raise the case count.

---

### Stage 6 — Audit: `VALID / INVALID / INCOMPLETE`

After Stage 1–5 produce at least 35 distinct AI-generated cases, Nguyễn Đoàn
Xuân Thu reviews every case:

- `VALID`: executable and correct against the cited specification/requirement.
- `INVALID`: expected result or assumption is wrong/unsupported; provide the
  corrected oracle.
- `INCOMPLETE`: missing context, setup, assertions, cleanup, or traceability;
  describe and apply the required addition.

The final verdict is the student's human judgment, not another automatic AI
label. Save the per-case review to `audit.md` and keep the original case plus
the correction traceable.

---

### Stage 7 — Extend: ≥ 5 student-added cases

Add at minimum 5 genuinely new cases per API that the generated suite missed,
especially around security and state transitions. Do not count a corrected AI
case as a student-added case. Each row must include `Why AI missed this:` with
a concrete reason such as prompt scope, an unsupported model assumption,
cross-request state, role/ownership context, or API-specific behavior.

---

## Output Contract

### `ai-generated.md`

```markdown
# AI-Generated Test Cases — {FR} {Endpoint}

| ID | Category | Requirement | Input / risk | Precondition | Expected status | Expected body / postcondition | Setup / auth | Cleanup | Audit | Reasoning | Student fix |
|----|----------|-------------|--------------|--------------|-----------------|-------------------------------|--------------|---------|-------|-----------|-------------|
| TC-FR17-003 | domain/code | FR-17 required fields | omit code | admin; code absent | Unspecified; must reject | rejected (non-2xx); no coupon added | run-scoped-code; auth=admin | none expected | PENDING HUMAN | — | — |
```

- Minimum ≥ 35 distinct AI rows (one distinct risk each, no Cartesian padding); IDs sequential `TC-{FR}-{NNN}`.
- The generator never writes a verdict: every `Audit` cell is `PENDING HUMAN`; the student fills `VALID | INVALID | INCOMPLETE`, reasoning and fix in `audit.md`.
- `Expected status` is `Unspecified; …` unless the README/API spec documents it.
- Student-added rows live in `student-added.md` with a `Why AI missed this` column.

### `*-cases.json` (generator output, before audit)

```json
{
  "_id": "TC-FR17-003", "_desc": "missing-code", "source": "AI",
  "category": "domain/code", "risk": "missing-code", "requirement": "FR-17 required fields",
  "inputSummary": "omit code", "precondition": "...", "body": { "type": "percent", "discount_value": 15 },
  "oracle": "NORMATIVE", "expectMode": "reject", "expectStatus": null,
  "expected": "Reject because a documented constraint is violated; status/schema unspecified",
  "assertions": ["rejected-non-2xx", "no-coupon-added"],
  "authMode": "admin", "fixture": "run-scoped-code", "executionMode": "newman", "cleanup": "...",
  "audit": "PENDING HUMAN", "reasoning": "", "studentFix": "",
  "actualStatus": "", "actualResult": "", "evidence": "", "bugId": ""
}
```

- `oracle` is `NORMATIVE` only when README/API spec states the rule; otherwise `INCOMPLETE` with `expectMode: "exploratory"` (capture only, never a bug).
- `expectStatus` stays `null` unless the specification documents the status. Never gate `status == 200` or `status != 200` on an undocumented status.
- Valid JSON, no comments, no secrets; actual result, evidence and bug ID stay empty until a genuine execution.

### Gating rules used by the executable suites (M2–M4)

| Expectation | Gate |
|---|---|
| success | non-error (2xx) response + documented body/formula or persistence read back through a documented API |
| reject | non-2xx + no documented success result + no side effect (list/usage count unchanged) |
| exploratory (`INCOMPLETE`) | response received; capture status, content type, keys and stored values only |

### Downstream pipeline (after audit and Stage 7)

1. A builder script reads `audit.md` + `student-added.md` + the generated JSON and writes the reviewed data file and the Postman collection
   (human verdicts are copied, never recomputed; `INVALID`/`INCOMPLETE` oracles run as capture-only).
2. `run-suite.js` copies the SUT without its database, lets the server create a fresh one, starts the fixture helper, runs Newman per collection and
   writes console + HTML + sanitized JSON + a per-case result matrix; failures stay failures.
3. Only genuine, reproduced defects become bug reports; screenshots, issues and verdicts are human-owned.

Every request executed by Postman/Newman must carry:

```http
X-Student-Id: 23120170
```

Prefer a collection-level pre-request script. Capture the required real console
screenshot showing this header; never generate or fabricate that evidence.

---

## Worked Example — FR-14 `POST /api/categories`

**Stage 1 output (spec parse):**
- `name`: body field documented as a category name; further constraints are
  unspecified in `api_specification.md`.
- Auth: valid JWT and admin role required by the Pool C/admin requirement and
  SEC-03.
- Success/error status and exact schemas come only from the README/API spec; if absent they
  stay `unspecified`. Source code may be read to build fixtures and diagnose failures, never as the oracle.

**Stage 2 — example name partitions:**
valid · empty · missing · null · wrong-type · very-long · unicode ·
whitespace-only · duplicate · SQL-meta · XSS.

**Stage 3 — applicable security focus:**
SEC-02 valid JWT · SEC-03 non-admin token must be rejected · SEC-04 stored name
must be safely rendered · SEC-05 SQL metacharacters must not alter the query.
SEC-01, SEC-06, and SEC-07 are N/A to this endpoint with reasons.

**Stage 4 — schema:**
Assert only fields/statuses documented by the README/API spec. Mark missing
schema detail `INCOMPLETE` during audit rather than inventing `{message,id}`.

**Stage 5 — lifecycle examples:**
create → list-contains → rename → list-reflects-change → delete → list-absent,
including non-existent IDs and repeated deletion where supported by the API
selection.

**Audit focus:**
- An AI assumption that any valid JWT is enough for an admin endpoint is
  `INVALID` under SEC-03.
- An assumed duplicate-name status not specified by the contract is
  `INCOMPLETE`, not automatically a known bug.
- Observed SUT behavior is filled only after Postman/Newman execution.

## Guardrails

- Preserve the staged prompting approach required by HW06; no one-shot suite.
- Do not fabricate execution results, screenshots, CI runs, issue URLs, or
  student review.
- Redact JWTs, passwords, OTPs, cookies, and private test data from reports.
- Do not commit, push, create an issue, or change remote state unless the
  current student request explicitly authorizes that action.
- If the student explicitly excludes a maintenance session from the assignment
  record, do not add that session to either prompt log or AI audit log.
