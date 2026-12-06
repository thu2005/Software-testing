// M4 FR-17 Stage 2–5 generator for POST /api/admin/coupons.
// Oracles: README FR-12/FR-17/SEC-02..05 and api_specification.md §6.4 only. Never invents a status/schema.
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "../..");
const outDir = path.join(root, "test-cases", "fr17");
const dataDir = path.join(root, "api-tests", "data");

const BASE = { code: "{{code}}", type: "percent", discount_value: 15, min_order_amount: 200000, expired_at: "2099-12-31", max_uses_per_user: 1 };
const FIELD_REQ = "FR-17 required fields";

function tc(category, risk, requirement, inputSummary, o = {}) {
  const body = { ...BASE, ...(o.body || {}) };
  for (const f of o.omit || []) delete body[f];
  return {
    category, risk, requirement, inputSummary,
    precondition: o.precondition || "Disposable database; authenticated admin; run-scoped code absent from GET /api/coupons",
    body, omitFields: o.omit || [],
    oracle: o.oracle || "NORMATIVE",
    expectMode: o.expectMode || "success",
    expected: o.expected || "Create accepted (non-error response); GET /api/coupons then lists the coupon with the submitted code and values; exact status/body unspecified",
    assertions: o.assertions || ["non-error-response", "persisted-in-coupon-list", "persisted-values-match"],
    authMode: o.authMode || "admin",
    fixture: o.fixture || "run-scoped-code",
    executionMode: o.executionMode || "newman",
    cleanup: o.cleanup || "DELETE /api/admin/coupons/:id for the listed run-scoped coupon; verify absent",
  };
}
const reject = (category, risk, requirement, inputSummary, o = {}) => tc(category, risk, requirement, inputSummary, {
  ...o, expectMode: "reject",
  expected: o.expected || "Reject because a documented FR-17 constraint is violated (non-2xx); status and error schema unspecified; no coupon with the run-scoped code exists afterwards",
  assertions: o.assertions || ["rejected-non-2xx", "no-coupon-added"],
  cleanup: o.cleanup || "none expected; if a coupon was wrongly created, delete it by listed ID and record the defect",
});
const explore = (category, risk, requirement, inputSummary, o = {}) => tc(category, risk, requirement, inputSummary, {
  ...o, oracle: "INCOMPLETE", expectMode: "exploratory",
  expected: o.expected || "The requirement does not define this constraint; capture status/body and whether the coupon was persisted, no pass/fail verdict",
  assertions: o.assertions || ["response-received", "capture-status-shape-and-persistence"],
  cleanup: o.cleanup || "delete any created run-scoped coupon by listed ID; verify absent",
});

const cases = [
  // ---- Stage 2: domain partitions ----
  tc("domain/code", "valid-percent-coupon", "FR-17; API spec §6.4", "Valid percent coupon (API example shape)"),
  tc("domain/type", "valid-fixed-coupon", "FR-17", "Valid fixed coupon", { body: { type: "fixed", discount_value: 50000 } }),
  reject("domain/code", "missing-code", FIELD_REQ, "omit code", { omit: ["code"] }),
  reject("domain/code", "null-code", FIELD_REQ, "code is null", { body: { code: null } }),
  reject("domain/code", "empty-code", FIELD_REQ, "code is an empty string", { body: { code: "" } , assertions: ["rejected-non-2xx", "no-empty-code-coupon-added"] }),
  reject("domain/code", "numeric-code", "API spec §6.4 (string code)", "code is a number", { body: { code: 777123 }, assertions: ["rejected-non-2xx", "no-numeric-code-coupon-added"] }),
  reject("domain/code", "duplicate-seeded-code", "FR-17 unique code", "code SAVE10 already exists", {
    body: { code: "SAVE10" }, precondition: "Seeded SAVE10 present", assertions: ["rejected-non-2xx", "seeded-coupon-count-unchanged"],
  }),
  explore("domain/code", "case-variant-duplicate-code", "FR-17 contract gap", "save10 differs from SAVE10 only by case", {
    body: { code: "save10" }, expected: "Case sensitivity of the unique code is unspecified; capture whether the case variant is accepted",
  }),
  explore("domain/code", "whitespace-padded-code", "FR-17 contract gap", "code with leading and trailing spaces", {
    body: { code: " {{code}} " }, expected: "Trimming is unspecified; capture the stored code exactly",
  }),
  explore("domain/code", "unicode-code", "FR-17 contract gap", "Vietnamese diacritics in code", { body: { code: "GIẢM-{{code}}" } }),
  explore("domain/code", "very-long-code", "FR-17 contract gap", "code of 300 characters", { body: { code: "L{{code}}{{pad300}}" } }),
  reject("domain/type", "missing-type", FIELD_REQ, "omit type", { omit: ["type"] }),
  reject("domain/type", "null-type", FIELD_REQ, "type is null", { body: { type: null } }),
  reject("domain/type", "invalid-type-value", "FR-17 type is percent/fixed", "type = amount", { body: { type: "amount" } }),
  reject("domain/type", "numeric-type", "FR-17 type is percent/fixed", "type = 1", { body: { type: 1 } }),
  explore("domain/type", "uppercase-type", "FR-17 contract gap", "type = PERCENT", { body: { type: "PERCENT" }, expected: "Case sensitivity of type is unspecified; capture behavior" }),
  reject("domain/discount_value", "missing-discount-value", FIELD_REQ, "omit discount_value", { omit: ["discount_value"] }),
  reject("domain/discount_value", "zero-discount-value", "FR-17 discount_value > 0", "discount_value = 0", { body: { discount_value: 0 } }),
  reject("domain/discount_value", "negative-discount-value", "FR-17 discount_value > 0", "discount_value = -1", { body: { discount_value: -1 } }),
  tc("domain/discount_value", "minimum-positive-discount", "FR-17 discount_value > 0", "discount_value = 1 (smallest documented integer above zero)", { body: { discount_value: 1 } }),
  reject("domain/discount_value", "null-discount-value", FIELD_REQ, "discount_value is null", { body: { discount_value: null } }),
  reject("domain/discount_value", "non-numeric-discount-value", "API spec §6.4 (number)", "discount_value = abc", { body: { discount_value: "abc" } }),
  explore("domain/discount_value", "numeric-string-discount", "FR-17 contract gap", 'discount_value = "15"', { body: { discount_value: "15" }, expected: "Numeric-string coercion is unspecified; capture behavior" }),
  explore("domain/discount_value", "fractional-discount", "FR-17 contract gap", "discount_value = 0.5", { body: { discount_value: 0.5 }, expected: "Integer-only is unspecified; capture accept/reject and stored value" }),
  tc("domain/discount_value", "percent-exactly-100", "FR-17 discount_value > 0", "percent coupon with discount_value = 100", { body: { discount_value: 100 } }),
  explore("domain/discount_value", "percent-over-100", "FR-17 contract gap", "percent coupon with discount_value = 101", { body: { discount_value: 101 }, expected: "No maximum percent is documented; exploratory, never a bug on its own" }),
  reject("domain/min_order_amount", "missing-min-order", FIELD_REQ, "omit min_order_amount", { omit: ["min_order_amount"] }),
  tc("domain/min_order_amount", "min-order-zero", "FR-17 min_order_amount >= 0", "min_order_amount = 0 (boundary)", { body: { min_order_amount: 0 } }),
  reject("domain/min_order_amount", "negative-min-order", "FR-17 min_order_amount >= 0", "min_order_amount = -1", { body: { min_order_amount: -1 } }),
  reject("domain/min_order_amount", "null-min-order", FIELD_REQ, "min_order_amount is null", { body: { min_order_amount: null } }),
  reject("domain/min_order_amount", "non-numeric-min-order", "API spec §6.4 (number)", "min_order_amount = abc", { body: { min_order_amount: "abc" } }),
  reject("domain/max_uses_per_user", "missing-max-uses", FIELD_REQ, "omit max_uses_per_user", { omit: ["max_uses_per_user"] }),
  reject("domain/max_uses_per_user", "zero-max-uses", "FR-17 max_uses_per_user >= 1", "max_uses_per_user = 0", { body: { max_uses_per_user: 0 } }),
  reject("domain/max_uses_per_user", "negative-max-uses", "FR-17 max_uses_per_user >= 1", "max_uses_per_user = -1", { body: { max_uses_per_user: -1 } }),
  tc("domain/max_uses_per_user", "max-uses-one", "FR-17 max_uses_per_user >= 1", "max_uses_per_user = 1 (boundary)", { body: { max_uses_per_user: 1 } }),
  reject("domain/max_uses_per_user", "null-max-uses", FIELD_REQ, "max_uses_per_user is null", { body: { max_uses_per_user: null } }),
  reject("domain/max_uses_per_user", "non-numeric-max-uses", "API spec §6.4 (number)", "max_uses_per_user = abc", { body: { max_uses_per_user: "abc" } }),
  explore("domain/max_uses_per_user", "fractional-max-uses", "FR-17 contract gap", "max_uses_per_user = 1.5", { body: { max_uses_per_user: 1.5 }, expected: "Integer-only is unspecified; capture accept/reject and stored value" }),
  reject("domain/expired_at", "missing-expired-at", FIELD_REQ, "omit expired_at", { omit: ["expired_at"] }),
  reject("domain/expired_at", "null-expired-at", FIELD_REQ, "expired_at is null", { body: { expired_at: null } }),
  explore("domain/expired_at", "invalid-date-string", "FR-17 contract gap", "expired_at = not-a-date", { body: { expired_at: "not-a-date" }, expected: "Date format validation is unspecified; capture behavior" }),
  explore("domain/expired_at", "past-expiry-date", "FR-17 contract gap", "expired_at = 2020-01-01", { body: { expired_at: "2020-01-01" }, expected: "A future-only constraint is not documented; exploratory, never a bug on its own" }),
  explore("domain/expired_at", "datetime-expiry-format", "FR-17 contract gap", "expired_at as ISO date-time with offset", { body: { expired_at: "2099-12-31T23:59:59+07:00" }, expected: "Accepted date-time formats are unspecified; capture stored value" }),
  // ---- Stage 3: security ----
  reject("security/auth", "missing-jwt", "SEC-02; FR-12", "no Authorization header", { authMode: "none" }),
  reject("security/auth", "malformed-jwt", "SEC-02; FR-12", "Authorization: Bearer not.a.valid-jwt", { authMode: "malformed" }),
  reject("security/auth", "expired-jwt", "SEC-02; FR-12", "admin token expired one hour ago", { authMode: "expired" }),
  reject("security/auth", "tampered-jwt-signature", "SEC-02; FR-12", "admin token with altered signature", { authMode: "bad-signature" }),
  reject("security/auth", "alg-none-jwt", "SEC-02; FR-12", "unsigned token with alg none claiming admin", { authMode: "alg-none" }),
  reject("security/role", "non-admin-user-jwt", "SEC-03; FR-12", "valid JWT with role = user", { authMode: "user", precondition: "Disposable database; registered run-scoped non-admin user" }),
  tc("security/sql", "sql-meta-code", "SEC-05", "code contains SQL metacharacters", {
    body: { code: "X' OR '1'='1-{{code}}" }, expected: "Parameterized query keeps the value as data: no SQL effect, coupons/coupon_usage/users tables intact; if accepted, GET /api/coupons lists the exact string",
    assertions: ["tables-intact", "stored-code-matches-if-accepted"],
  }),
  reject("security/sql", "sql-drop-in-type", "SEC-05; FR-17 type", "type carries a DROP TABLE payload", {
    body: { type: "percent'; DROP TABLE coupons;--" }, assertions: ["rejected-non-2xx", "no-coupon-added", "tables-intact"],
  }),
  explore("security/xss", "xss-shaped-code", "SEC-04 (cross-layer)", "code = <script>alert(1)</script>", {
    body: { code: "<script>alert(1)</script>{{code}}" }, expected: "API may store the string; SEC-04 is verified only by UI rendering evidence, so the API verdict stays INCOMPLETE",
    assertions: ["response-received", "capture-stored-code", "ui-rendering-evidence-pending"],
  }),
  explore("security/mass-assignment", "extra-is-active-field", "FR-17 contract gap", "extra field is_active = 0 in the body", {
    body: { is_active: 0 }, expected: "Extra fields are undocumented; capture whether is_active is honored or ignored",
  }),
  // ---- Stage 4: schema ----
  tc("schema/persistence", "persisted-fields-match-submission", "FR-17 view; API spec §6.4", "Create then read back every field", {
    body: { code: "{{code}}", type: "fixed", discount_value: 12345, min_order_amount: 54321, expired_at: "2098-06-15", max_uses_per_user: 3 },
    expected: "GET /api/coupons lists exactly one coupon with the submitted code, type, discount_value, min_order_amount, expired_at and max_uses_per_user",
    assertions: ["non-error-response", "exactly-one-persisted", "all-six-fields-match"],
  }),
  explore("schema/error", "error-schema-unspecified", "API spec §6.4 gap", "invalid type error response", {
    body: { type: "amount" }, expected: "Error body/Content-Type/keys are unspecified; capture them as non-gating evidence",
    assertions: ["rejected-non-2xx", "capture-error-status-content-type-and-keys"],
  }),
  explore("schema/success", "success-response-shape", "API spec §6.4 gap", "inspect the success response body", {
    expected: "Success status/body are unspecified; capture content type, keys and whether an id is returned (observation only)",
    assertions: ["response-received", "capture-success-content-type-and-keys"],
  }),
  // ---- Stage 5: state ----
  reject("state/unique", "duplicate-run-created-code", "FR-17 unique code", "same code created twice in sequence", {
    precondition: "Disposable database; admin; coupon with the code was just created", fixture: "pre-created-coupon",
    assertions: ["first-create-accepted", "second-rejected-non-2xx", "exactly-one-coupon-with-code"],
    cleanup: "DELETE the single listed coupon; verify absent",
  }),
  tc("state/lifecycle", "create-delete-recreate-code", "FR-17 add/delete; unique code", "Create, delete, then create the same code again", {
    precondition: "Disposable database; admin; run-scoped code absent", fixture: "pre-created-then-deleted-coupon",
    expected: "After deletion the code is free again: the second create is accepted and listed exactly once",
    assertions: ["first-create-accepted", "delete-removes-from-list", "second-create-accepted", "exactly-one-persisted"],
  }),
  reject("state/side-effect", "rejected-create-no-partial-record", "FR-17 validation", "invalid discount_value with an otherwise new code", {
    body: { discount_value: -5 }, assertions: ["rejected-non-2xx", "no-coupon-added", "total-coupon-count-unchanged"],
  }),
];

function finalize(rows) {
  return rows.map((row, i) => ({
    _id: `TC-FR17-${String(i + 1).padStart(3, "0")}`, _desc: row.risk, source: "AI",
    category: row.category, risk: row.risk, requirement: row.requirement, inputSummary: row.inputSummary,
    precondition: row.precondition, body: row.body, omitFields: row.omitFields,
    oracle: row.oracle, expectMode: row.expectMode, expectStatus: null, expected: row.expected,
    assertions: row.assertions, authMode: row.authMode, fixture: row.fixture, executionMode: row.executionMode,
    cleanup: row.cleanup, audit: "PENDING HUMAN", reasoning: "", studentFix: "",
    actualStatus: "", actualResult: "", evidence: "", bugId: "",
  }));
}

function validate(rows) {
  const errors = [];
  if (rows.length < 35) errors.push(`Expected at least 35 cases, got ${rows.length}`);
  const risks = new Set();
  rows.forEach((row, i) => {
    if (risks.has(row.risk)) errors.push(`Duplicate risk ${row.risk}`);
    risks.add(row.risk);
    for (const f of ["category", "requirement", "precondition", "expected", "cleanup", "authMode"]) if (!row[f]) errors.push(`${row._id} missing ${f}`);
    if (row.assertions.some((a) => /^status-/.test(a))) errors.push(`${row._id} gates an undocumented HTTP status`);
  });
  const need = (risk, mode, oracle) => {
    const r = rows.find((x) => x.risk === risk);
    if (!r || r.expectMode !== mode || r.oracle !== oracle) errors.push(`${risk} must be ${oracle}/${mode}`);
  };
  need("percent-over-100", "exploratory", "INCOMPLETE");
  need("past-expiry-date", "exploratory", "INCOMPLETE");
  need("fractional-max-uses", "exploratory", "INCOMPLETE");
  need("non-admin-user-jwt", "reject", "NORMATIVE");
  need("min-order-zero", "success", "NORMATIVE");
  need("zero-max-uses", "reject", "NORMATIVE");
  if (errors.length) throw new Error(errors.join("\n"));
}

const mdCell = (v) => String(v).replaceAll("|", "\\|").replaceAll("\n", " ");
const expStatus = (r) => (r.expectMode === "success" ? "Unspecified; non-error response required" : r.expectMode === "reject" ? "Unspecified; must reject" : "INCOMPLETE / capture only");

function renderCases(rows) {
  const L = [
    "# AI-Generated Test Cases — FR-17 `POST /api/admin/coupons`", "",
    "> Generated through Stages 1–5 of `api-test-generator`. Human Stage 6 audit is intentionally pending.",
    "> `INCOMPLETE` identifies a missing requirement oracle, not an observed SUT result.", "",
    `**AI-generated inventory:** ${rows.length} distinct cases`, "**Student-added inventory:** 0 (Stage 7 not started)", "**Execution status:** Not run", "",
    "| ID | Category | Requirement | Input / risk | Precondition | Expected status | Expected body / postcondition | Setup / auth | Cleanup | Audit | Reasoning | Student fix |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|",
  ];
  for (const r of rows) L.push(`| ${r._id} | ${mdCell(r.category)} | ${mdCell(r.requirement)} | ${mdCell(r.inputSummary)} | ${mdCell(r.precondition)} | ${mdCell(expStatus(r))} | ${mdCell(r.expected)} | ${mdCell(`${r.fixture}; auth=${r.authMode}`)} | ${mdCell(r.cleanup)} | PENDING HUMAN | — | — |`);
  L.push("", "## Generation boundaries", "",
    "- Exact success/error status codes and bodies are undocumented and never invented; success is a non-error response plus persistence in `GET /api/coupons`.",
    "- FR-17 normative rules: six required fields, unique `code`, `type` ∈ {percent, fixed}, `discount_value > 0`, `min_order_amount >= 0`, `max_uses_per_user >= 1`; admin-only (FR-12, SEC-02, SEC-03).",
    "- `percent > 100`, past `expired_at`, integer-only numerics, string coercion, code format/case/whitespace/length, date format and extra fields stay exploratory/`INCOMPLETE`.",
    "- Source code was not used as an oracle. No actual result, evidence, bug ID or human verdict is recorded before execution/review.");
  return L.join("\n");
}

function renderStages(rows) {
  const n = (p) => rows.filter((r) => r.category.startsWith(p)).length;
  const inc = rows.filter((r) => r.oracle === "INCOMPLETE").length;
  return `# FR-17 Generation Stages

## Stage 1 — Parse specification

Reviewed contract: \`contract.md\`. Six required body fields, admin-only access, and verification through
\`GET /api/coupons\` with cleanup through \`DELETE /api/admin/coupons/:id\`. Success/error statuses and schemas are unspecified.

## Stage 2 — Domain partitions

- \`code\`: ${n("domain/code")}, \`type\`: ${n("domain/type")}, \`discount_value\`: ${n("domain/discount_value")}
- \`min_order_amount\`: ${n("domain/min_order_amount")}, \`max_uses_per_user\`: ${n("domain/max_uses_per_user")}, \`expired_at\`: ${n("domain/expired_at")}

Each field has missing / null / wrong-type / boundary / valid partitions; undocumented constraints are exploratory.

## Stage 3 — Security mapping

- SEC-01 N/A; SEC-06/07 N/A.
- SEC-02: missing, malformed, expired, tampered and \`alg: none\` tokens must be rejected.
- SEC-03/FR-12: a valid non-admin JWT must be rejected.
- SEC-05: SQL metacharacters in \`code\`/\`type\` must stay data and leave tables intact.
- SEC-04: stored XSS-shaped \`code\` is cross-layer; the API case is \`INCOMPLETE\` until UI evidence exists.

## Stage 4 — Schema / persistence oracle

Success is verified by reading the coupon back from \`GET /api/coupons\` and comparing all six submitted fields. Success and
error body shapes are capture-only because the specification omits them.

## Stage 5 — State and lifecycle

Duplicate create, create → delete → recreate, and no side effect from a rejected create (list count unchanged).

## Inventory

| Stage | Count |
|---|---:|
| Stage 2 — Domain partitions | ${n("domain/")} |
| Stage 3 — Security/auth | ${n("security/")} |
| Stage 4 — Schema | ${n("schema/")} |
| Stage 5 — State | ${n("state/")} |
| **Total AI-generated** | **${rows.length}** |

Normative: ${rows.length - inc}; exploratory/\`INCOMPLETE\`: ${inc}.

## Pending stages

- Stage 6: student audits all ${rows.length} rows as VALID, INVALID, or INCOMPLETE.
- Stage 7: student adds at least five genuinely new cases with “Why AI missed this”.
- Collection/execution blocked on those human-owned stages; no result or bug claim exists.
`;
}

function renderReview(rows) {
  const inc = rows.filter((r) => r.oracle === "INCOMPLETE").length;
  return `# M4 FR-17 Generation Technical Review

AI consistency review, not the student's Stage 6 verdict.

| Check | Result |
|---|---|
| Minimum AI-generated cases | PASS — ${rows.length} >= 35 |
| Sequential unique IDs | PASS — TC-FR17-001 through TC-FR17-${String(rows.length).padStart(3, "0")} |
| Unique risk labels | PASS — ${rows.length}/${rows.length} |
| Normative vs incomplete | PASS — ${rows.length - inc} normative, ${inc} incomplete |
| Invented success/error status or schema | PASS — none |
| Six required fields each have missing/null cases | PASS |
| Boundaries (\`discount_value\` 0/1, \`min_order_amount\` 0/-1, \`max_uses\` 0/1) | PASS |
| percent > 100, past date, integer-only, coercion | PASS — exploratory/INCOMPLETE |
| SEC-02 / SEC-03 / SEC-05 | PASS — rejection and tables-intact oracles |
| SEC-04 | PASS — API case stays INCOMPLETE pending UI evidence |
| Human audit / execution fabrication | PASS — every row PENDING HUMAN, no actual/evidence/bug |

## Known generator choices to challenge in audit

- Omitted/\`null\` \`max_uses_per_user\` is treated as a violation because FR-17 lists it as required; the implementation may default it, but that is not the oracle.
- Empty-string \`code\` and wrong-type (numeric) \`code\`/\`type\` are treated as required-field/type violations from the API example; they are the most contestable normative rows.
- Percent exactly 100 is a normative success (only \`> 0\` is documented).

## Gate still open

Nguyễn Đoàn Xuân Thu must review all rows into \`audit.md\` and add at least five student-authored cases.
`;
}

const rows = finalize(cases);
validate(rows);
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "ai-generated.md"), `${renderCases(rows)}\n`, "utf8");
fs.writeFileSync(path.join(outDir, "generation-stages.md"), renderStages(rows), "utf8");
fs.writeFileSync(path.join(outDir, "generation-review.md"), renderReview(rows), "utf8");
fs.writeFileSync(path.join(dataDir, "fr17-cases.json"), `${JSON.stringify(rows, null, 2)}\n`, "utf8");
console.log(JSON.stringify({ generated: rows.length, normative: rows.filter((r) => r.oracle === "NORMATIVE").length }, null, 2));
