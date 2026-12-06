const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "../..");
const outDir = path.join(root, "test-cases", "fr09");
const dataDir = path.join(root, "api-tests", "data");

const BASE = {
  code: "SAVE10",
  total_amount: 500000,
  user_id: "{{testUserId}}",
};

function tc(category, risk, requirement, inputSummary, options = {}) {
  return {
    category,
    risk,
    requirement,
    inputSummary,
    precondition: options.precondition || "Disposable database; seeded active coupon; authenticated test user below the usage limit",
    body: { ...BASE, ...(options.body || {}) },
    omitFields: options.omitFields || [],
    oracle: options.oracle || "NORMATIVE",
    expectMode: options.expectMode || "success",
    expectStatus: options.expectStatus === undefined ? null : options.expectStatus,
    expected: options.expected || "Apply succeeds and returns the documented discount calculation",
    assertions: options.assertions || ["documented-success-fields", "formula-correct"],
    authMode: options.authMode || "valid-user",
    fixture: options.fixture || "seeded-coupons",
    usageSeed: options.usageSeed || "none",
    executionMode: options.executionMode || "newman",
    cleanup: options.cleanup || "delete run-scoped usage rows and fixtures only",
  };
}

function reject(category, risk, requirement, inputSummary, options = {}) {
  return tc(category, risk, requirement, inputSummary, {
    ...options,
    expectMode: options.expectMode || "reject",
    expectStatus: null,
    expected: options.expected || "Reject because at least one documented FR-09 condition is not satisfied; exact status and error schema are unspecified",
    assertions: options.assertions || ["response-received", "no-documented-success-body", "no-usage-side-effect"],
  });
}

function exploratory(category, risk, requirement, inputSummary, options = {}) {
  return tc(category, risk, requirement, inputSummary, {
    ...options,
    oracle: "INCOMPLETE",
    expectMode: options.expectMode || "exploratory",
    expectStatus: null,
    expected: options.expected || "The requirement does not define this constraint; capture behavior without a pass/fail transport oracle",
    assertions: options.assertions || ["response-received", "capture-status-and-shape"],
  });
}

const cases = [
  tc("domain/code", "active-percent-code", "FR-09 C1–C5; formula", "SAVE10 with all five conditions satisfied", {
    expected: "Successful JSON response; discount_amount = 50000 and final_amount = 450000; exact status is unspecified",
  }),
  tc("domain/code", "active-fixed-code", "FR-09 C1–C5; formula", "BIGBUY with all five conditions satisfied", {
    body: { code: "BIGBUY", total_amount: 600000 },
    expected: "Successful JSON response; discount_amount = 50000 and final_amount = 550000; exact status is unspecified",
  }),
  reject("domain/code", "empty-code", "FR-09 C1", "code is empty", { body: { code: "" } }),
  reject("domain/code", "missing-code", "FR-09 C1; API spec §5.1", "omit code", { omitFields: ["code"] }),
  reject("domain/code", "null-code", "FR-09 C1", "code is null", { body: { code: null } }),
  reject("domain/code", "numeric-code", "FR-09 C1; API spec §5.1", "code is a number", { body: { code: 12345 } }),
  reject("domain/code", "unknown-code", "FR-09 C1", "well-formed code absent from database", { body: { code: "NOT_FOUND_FR09" } }),
  reject("domain/code", "inactive-code", "FR-09 C1", "existing coupon with is_active = 0", {
    body: { code: "FR09_INACTIVE" }, fixture: "inactive-coupon",
  }),
  reject("domain/code", "expired-code", "FR-09 C2", "EXPIRED coupon", {
    body: { code: "EXPIRED", total_amount: 200000 },
  }),
  exploratory("domain/code", "lowercase-code", "FR-09 contract gap", "save10 lowercase", {
    body: { code: "save10" }, expected: "Coupon-code case normalization is unspecified; capture behavior",
  }),
  exploratory("domain/code", "leading-space-code", "FR-09 contract gap", "SAVE10 with leading space", {
    body: { code: " SAVE10" }, expected: "Coupon-code trimming is unspecified; capture behavior",
  }),
  exploratory("domain/code", "trailing-space-code", "FR-09 contract gap", "SAVE10 with trailing space", {
    body: { code: "SAVE10 " }, expected: "Coupon-code trimming is unspecified; capture behavior",
  }),

  tc("domain/total_amount", "amount-equals-percent-threshold", "FR-09 C3; percent formula", "total_amount = SAVE10 min_order_amount = 300000", {
    body: { total_amount: 300000 }, expected: "C3 uses >=, so apply succeeds; discount_amount = 30000 and final_amount = 270000",
  }),
  tc("domain/total_amount", "amount-above-percent-threshold", "FR-09 C3; percent formula", "total_amount = 300001", {
    body: { total_amount: 300001 }, expected: "Apply succeeds; discount_amount = 30000.1 and final_amount = 270000.9",
  }),
  reject("domain/total_amount", "amount-below-threshold", "FR-09 C3", "total_amount = 299999", { body: { total_amount: 299999 } }),
  reject("domain/total_amount", "zero-amount", "FR-09 C3", "total_amount = 0", { body: { total_amount: 0 } }),
  reject("domain/total_amount", "negative-amount", "FR-09 C3", "total_amount = -1", { body: { total_amount: -1 } }),
  reject("domain/total_amount", "missing-amount", "FR-09 C3; API spec §5.1", "omit total_amount", { omitFields: ["total_amount"] }),
  reject("domain/total_amount", "null-amount", "FR-09 C3", "total_amount is null", { body: { total_amount: null } }),
  exploratory("domain/total_amount", "numeric-string-amount", "API spec §5.1 type gap", "total_amount = '500000'", {
    body: { total_amount: "500000" }, expected: "Coercion of a numeric string is unspecified; capture behavior and returned types",
  }),
  exploratory("domain/total_amount", "boolean-amount", "API spec §5.1 type gap", "total_amount = true", {
    body: { total_amount: true }, expected: "Wrong-type handling and rejection status are unspecified; capture behavior",
  }),
  exploratory("domain/total_amount", "object-amount", "API spec §5.1 type gap", "total_amount is an object", {
    body: { total_amount: { value: 500000 } }, expected: "Wrong-type handling and rejection status are unspecified; capture behavior",
  }),
  exploratory("domain/total_amount", "float-amount", "FR-09 C3; integer-only constraint unspecified", "BIGBUY total_amount = 500000.5", {
    body: { code: "BIGBUY", total_amount: 500000.5 }, expected: "Integer-only currency handling is unspecified; capture whether the request is accepted and, if so, the returned calculation",
  }),
  tc("domain/total_amount", "huge-exact-amount", "FR-09 C3; fixed formula", "BIGBUY total_amount = 1000000000000", {
    body: { code: "BIGBUY", total_amount: 1000000000000 }, expected: "Apply succeeds; discount_amount = 50000 and final_amount = 999999950000",
  }),
  tc("domain/total_amount", "fixed-discount-equals-total", "FR-09 formula", "run-scoped fixed coupon discount equals total", {
    body: { code: "FR09_FIXED_EQUAL", total_amount: 100000 }, fixture: "fixed-equal-coupon",
    expected: "Apply succeeds; discount_amount = 100000 and final_amount = 0",
  }),
  exploratory("domain/total_amount", "fixed-discount-exceeds-total", "FR-09 formula; floor unspecified", "fixed discount exceeds total", {
    body: { code: "FR09_FIXED_OVER", total_amount: 100000 }, fixture: "fixed-over-total-coupon",
    expected: "The documented formula yields a negative final_amount, but no floor/cap rule is specified; capture behavior only",
  }),
  exploratory("domain/total_amount", "percent-over-100", "FR-09 formula; coupon constraint unspecified", "percent coupon has discount_value > 100", {
    body: { code: "FR09_PERCENT_150", total_amount: 100000 }, fixture: "percent-over-100-coupon",
    expected: "Coupon-creation bounds and negative final_amount handling are unspecified; capture behavior only",
  }),

  tc("security/auth", "matching-valid-jwt-and-user-id", "FR-09 C4–C5; SEC-02", "valid user JWT and matching user_id"),
  reject("security/auth", "missing-jwt", "FR-09 C4; SEC-02", "Authorization header omitted", {
    authMode: "none", assertions: ["no-documented-success-body", "protected-action-not-performed"],
    expected: "Reject because applying a coupon requires a valid JWT; exact status and error schema are unspecified",
  }),
  reject("security/auth", "malformed-jwt", "FR-09 C4; SEC-02", "Authorization: Bearer malformed", {
    authMode: "malformed", assertions: ["no-documented-success-body", "protected-action-not-performed"],
    expected: "Reject because the JWT is invalid; exact status and error schema are unspecified",
  }),
  reject("security/auth", "expired-jwt", "FR-09 C4; SEC-02", "expired but correctly signed JWT", {
    authMode: "expired", executionMode: "newman-plus-expired-token-fixture",
    assertions: ["no-documented-success-body", "protected-action-not-performed"],
    expected: "Reject because an expired JWT is not valid; exact status and error schema are unspecified",
  }),
  exploratory("domain/user_id", "missing-user-id", "API spec §5.1; FR-09 C4–C5 mismatch", "valid JWT but omit user_id", {
    omitFields: ["user_id"], expected: "The API example includes user_id, but requiredness and token fallback are unspecified; capture behavior without assuming apply records usage",
  }),
  exploratory("domain/user_id", "null-user-id", "API spec §5.1; FR-09 C4–C5 mismatch", "valid JWT and user_id = null", {
    body: { user_id: null }, expected: "Null handling and token fallback are unspecified; capture behavior",
  }),
  exploratory("domain/user_id", "string-user-id", "API spec §5.1 type gap", "valid JWT and user_id is numeric string", {
    body: { user_id: "{{testUserId}}" }, expected: "Identifier coercion is unspecified; capture behavior while verifying the JWT identity is authoritative",
  }),
  tc("security/identity", "nonexistent-body-user-id", "FR-09 C4–C5; SEC-02", "valid JWT but body user_id is nonexistent", {
    body: { user_id: 999999999 }, expected: "The authenticated JWT user is authoritative; C5 is evaluated for that user and apply succeeds while below the limit",
    assertions: ["documented-success-fields", "formula-correct", "jwt-identity-used-for-c5"],
  }),
  reject("security/identity", "spoof-unused-user-while-token-user-at-limit", "FR-09 C4–C5; SEC-02", "JWT user is at limit; body points to another unused user", {
    body: { user_id: "{{otherUserId}}" }, usageSeed: "token-user-at-limit",
    expected: "Reject based on the authenticated user's usage; body user_id must not bypass C5",
    assertions: ["no-documented-success-body", "token-user-usage-authoritative", "no-usage-side-effect"],
  }),
  tc("security/identity", "spoof-limited-user-while-token-user-unused", "FR-09 C4–C5; SEC-02", "JWT user unused; body points to another user at limit", {
    body: { user_id: "{{otherUserId}}" }, usageSeed: "other-user-at-limit",
    expected: "Apply succeeds because C5 belongs to the authenticated user, not the spoofed body ID",
    assertions: ["documented-success-fields", "formula-correct", "token-user-usage-authoritative"],
  }),
  tc("security/identity", "zero-body-user-id", "FR-09 C4–C5; SEC-02", "valid JWT and user_id = 0", {
    body: { user_id: 0 }, expected: "The valid JWT identity is authoritative; apply succeeds while that user is below the limit",
    assertions: ["documented-success-fields", "formula-correct", "jwt-identity-used-for-c5"],
  }),
  tc("security/auth", "valid-admin-jwt", "FR-09 C4–C5; SEC-02", "valid logged-in admin applies coupon for own identity", {
    authMode: "valid-admin", body: { user_id: "{{adminUserId}}" },
    expected: "C4 requires a valid logged-in user and does not exclude admin accounts; apply succeeds below the limit",
  }),

  tc("state/usage", "zero-prior-uses", "FR-09 C5", "authenticated user has zero prior uses", { usageSeed: "zero" }),
  tc("state/usage", "one-below-max", "FR-09 C5", "VIP100 max=2; authenticated user has one prior use", {
    body: { code: "VIP100", total_amount: 400000 }, usageSeed: "token-user-one-vip100",
    expected: "One prior use is below max=2, so apply succeeds; discount_amount = 100000 and final_amount = 300000",
  }),
  reject("state/usage", "exactly-at-max", "FR-09 C5", "SAVE10 max=1; authenticated user has one prior use", {
    usageSeed: "token-user-at-limit", expected: "Reject because usage_count equals max_uses_per_user; exact status and error schema are unspecified",
  }),
  reject("state/usage", "above-max", "FR-09 C5", "VIP100 max=2; authenticated user has three prior uses", {
    body: { code: "VIP100", total_amount: 400000 }, usageSeed: "token-user-above-vip100-limit",
    expected: "Reject because usage_count is above max_uses_per_user; exact status and error schema are unspecified",
  }),
  tc("state/usage", "other-coupon-usage-not-counted", "FR-09 C5", "user used BIGBUY at limit but has not used SAVE10", {
    usageSeed: "token-user-bigbuy-only", expected: "C5 is per coupon; SAVE10 apply succeeds and uses only SAVE10 usage count",
    assertions: ["documented-success-fields", "formula-correct", "usage-scoped-by-coupon-and-user"],
  }),
  tc("state/usage", "other-user-usage-not-counted", "FR-09 C5", "another user used SAVE10 at limit; authenticated user has zero uses", {
    usageSeed: "other-user-at-limit", expected: "C5 is per user; apply succeeds for the authenticated unused user",
    assertions: ["documented-success-fields", "formula-correct", "usage-scoped-by-coupon-and-user"],
  }),

  reject("security/SEC-05", "sql-meta-code", "SEC-05; FR-09 C1", "SQL metacharacters in code", {
    body: { code: "' OR 1=1 --" }, expected: "Input remains data, does not select a coupon, and cannot alter coupon/usage tables; exact rejection status is unspecified",
    assertions: ["no-documented-success-body", "coupon-table-intact", "usage-table-intact"], executionMode: "newman-plus-isolated-db-diagnostic",
  }),
  exploratory("security/SEC-04", "xss-shaped-code", "SEC-04 cross-layer", "script markup in coupon code", {
    body: { code: "<script>alert(1)</script>" }, executionMode: "newman-plus-ui-verification",
    expected: "API behavior alone cannot prove UI escaping; if the value is rendered, the UI must escape it and not execute script",
    assertions: ["capture-api-behavior", "verify-ui-escaped-rendering"],
  }),
  tc("schema/success", "percent-success-schema-and-formula", "API spec §5.1; FR-09 formula", "validate required success fields and percent calculation", {
    expected: "Successful JSON with numeric discount_amount=50000 and final_amount=450000; exact status is unspecified and additional keys are not forbidden",
    assertions: ["content-type-json", "required-fields-numeric", "percent-formula-correct"],
  }),
  tc("schema/success", "fixed-success-schema-and-formula", "API spec §5.1; FR-09 formula", "validate required success fields and fixed calculation", {
    body: { code: "BIGBUY", total_amount: 600000 }, expected: "Successful JSON with numeric discount_amount=50000 and final_amount=550000; exact status is unspecified",
    assertions: ["content-type-json", "required-fields-numeric", "fixed-formula-correct"],
  }),
  exploratory("schema/error", "error-schema-unspecified", "API spec §5.1 gap", "unknown coupon; capture error status and shape", {
    body: { code: "NOT_FOUND_SCHEMA" }, expected: "C1 requires rejection, but exact status, Content-Type, keys, and message are unspecified; only rejection is normative",
    assertions: ["no-documented-success-body", "capture-error-status-content-type-and-keys"],
  }),
  exploratory("state/lifecycle", "apply-does-not-record-usage", "FR-09 lifecycle gap", "compare usage count before and after successful apply", {
    usageSeed: "zero", expected: "Requirements define C5 but do not say apply writes usage; capture before/after count and do not treat unchanged or incremented count as a bug without an added requirement",
    assertions: ["documented-success-fields", "capture-usage-count-before-and-after"],
  }),
];

function finalize(rows) {
  return rows.map((row, index) => {
    const id = `TC-FR09-${String(index + 1).padStart(3, "0")}`;
    const body = { ...row.body };
    for (const field of row.omitFields) delete body[field];
    return {
      _id: id,
      _desc: row.risk,
      source: "AI",
      category: row.category,
      risk: row.risk,
      requirement: row.requirement,
      inputSummary: row.inputSummary,
      precondition: row.precondition,
      body,
      oracle: row.oracle,
      expectMode: row.expectMode,
      expectStatus: row.expectStatus,
      expected: row.expected,
      assertions: row.assertions,
      authMode: row.authMode,
      fixture: row.fixture,
      usageSeed: row.usageSeed,
      executionMode: row.executionMode,
      cleanup: row.cleanup,
      audit: "PENDING HUMAN",
      reasoning: "",
      studentFix: "",
      actualStatus: "",
      actualResult: "",
      evidence: "",
      bugId: "",
    };
  });
}

function validate(rows) {
  const errors = [];
  if (rows.length < 35) errors.push(`Expected at least 35 cases, got ${rows.length}`);
  const ids = new Set();
  const risks = new Set();
  rows.forEach((row, index) => {
    const expectedId = `TC-FR09-${String(index + 1).padStart(3, "0")}`;
    if (row._id !== expectedId) errors.push(`Non-sequential ID: ${row._id}, expected ${expectedId}`);
    if (ids.has(row._id)) errors.push(`Duplicate ID: ${row._id}`);
    if (risks.has(row.risk)) errors.push(`Duplicate risk: ${row.risk}`);
    ids.add(row._id);
    risks.add(row.risk);
    for (const field of ["category", "requirement", "precondition", "expected", "cleanup", "authMode", "usageSeed"]) {
      if (!row[field]) errors.push(`${row._id} missing ${field}`);
    }
    if (row.expectStatus !== null) errors.push(`${row._id} invents undocumented status ${row.expectStatus}`);
    if (row.assertions.some((assertion) => assertion === "status-200" || assertion === "status-not-200")) {
      errors.push(`${row._id} gates an undocumented HTTP status`);
    }
    if (row.audit !== "PENDING HUMAN") errors.push(`${row._id} fabricates human audit`);
    if (row.actualResult || row.evidence || row.bugId) errors.push(`${row._id} fabricates execution evidence`);
  });
  const c3Boundary = rows.find((row) => row.risk === "amount-equals-percent-threshold");
  if (!c3Boundary || c3Boundary.expectMode !== "success" || c3Boundary.oracle !== "NORMATIVE") errors.push("C3 equality boundary must be a normative success");
  for (const risk of ["fixed-discount-exceeds-total", "percent-over-100", "numeric-string-amount", "boolean-amount", "object-amount", "float-amount"]) {
    if (rows.find((row) => row.risk === risk)?.oracle !== "INCOMPLETE") errors.push(`${risk} must remain INCOMPLETE`);
  }
  for (const risk of ["missing-jwt", "malformed-jwt", "expired-jwt", "spoof-unused-user-while-token-user-at-limit"]) {
    if (rows.find((row) => row.risk === risk)?.expectMode !== "reject") errors.push(`${risk} must retain the requirement-backed rejection oracle`);
  }
  if (errors.length) throw new Error(errors.join("\n"));
}

function mdCell(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}

function expectedStatus(row) {
  if (row.expectMode === "success") return "Unspecified; documented success body required";
  if (row.expectMode === "reject") return "Unspecified; must reject";
  return "INCOMPLETE / capture only";
}

function renderCases(rows) {
  const lines = [
    "# AI-Generated Test Cases — FR-09 `POST /api/apply-coupon`",
    "",
    "> Generated through Stages 1–5 of `api-test-generator`. Human Stage 6 audit is intentionally pending.",
    "> `INCOMPLETE` identifies a missing requirement oracle, not an observed SUT result.",
    "",
    `**AI-generated inventory:** ${rows.length} distinct cases`,
    "**Student-added inventory:** 0 (Stage 7 not started)",
    "**Execution status:** Not run",
    "",
    "| ID | Category | Requirement | Input / risk | Precondition | Expected status | Expected body / postcondition | Setup / usage | Cleanup | Audit | Reasoning | Student fix |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|",
  ];
  for (const row of rows) {
    lines.push(`| ${row._id} | ${mdCell(row.category)} | ${mdCell(row.requirement)} | ${mdCell(row.inputSummary)} | ${mdCell(row.precondition)} | ${mdCell(expectedStatus(row))} | ${mdCell(row.expected)} | ${mdCell(`${row.fixture}; auth=${row.authMode}; usage=${row.usageSeed}`)} | ${mdCell(row.cleanup)} | PENDING HUMAN | — | — |`);
  }
  lines.push("", "## Generation boundaries", "",
    "- Exact error status codes and error schemas are undocumented and are never invented.",
    "- C4 and SEC-02 remain requirement oracles even though source inspection shows the current route lacks auth middleware.",
    "- C5 always means the authenticated user's per-coupon usage; body `user_id` is never trusted as the identity oracle.",
    "- Usage-limit setup is recorded through `POST /api/coupon-usage` or a disclosed isolated fixture; successful apply is not assumed to increment usage.",
    "- Negative `final_amount`, percent above 100, coercion, and integer-only behavior remain exploratory/`INCOMPLETE`.",
    "- No actual result, evidence, bug ID, or human verdict is recorded before execution/review.");
  return lines.join("\n");
}

function renderStages(rows) {
  const count = (prefix) => rows.filter((row) => row.category.startsWith(prefix)).length;
  return `# FR-09 Generation Stages

## Stage 1 — Parse specification

The reviewed contract is in \`contract.md\`. Normative inputs are coupon \`code\`, \`total_amount\`,
the authenticated identity required by C4/SEC-02, and the per-user usage state required by C5. The API
example includes body \`user_id\`, but FR-09 makes the logged-in JWT user authoritative. Success contains
\`discount_amount\` and \`final_amount\`; exact success/error statuses and error schemas are otherwise unspecified.

## Stage 2 — Domain partitions

- \`code\`: ${count("domain/code")} cases covering C1/C2 plus normalization gaps.
- \`total_amount\`: ${count("domain/total_amount")} cases covering C3, both formulas, types, and undocumented caps.
- \`user_id\`: ${count("domain/user_id")} contract/type-gap cases; identity spoofing is handled in Stage 3.

## Stage 3 — Security mapping

- SEC-01: N/A; this endpoint handles no password.
- SEC-02: applicable through C4; missing, malformed, and expired JWTs must be rejected.
- SEC-03: N/A; apply-coupon is not an admin API.
- SEC-04: cross-layer only; an XSS-shaped code needs UI rendering evidence, not an API-only verdict.
- SEC-05: applicable; SQL metacharacters must remain data and leave coupon/usage tables intact.
- SEC-06: N/A; no profile role update occurs.
- SEC-07: N/A; no OTP occurs.

Additional security cases bind C5 to the JWT identity and test body \`user_id\` spoofing in both directions.

## Stage 4 — Schema oracle

Success cases require JSON and numeric \`discount_amount\`/\`final_amount\`, then independently check the
documented percent and fixed formulas. Error shape remains \`INCOMPLETE\`; only requirement-backed rejection gates.

## Stage 5 — State and usage lifecycle

C5 covers zero, max−1, max, above-max, other-coupon, and other-user usage. Setup must record usage through
authenticated \`POST /api/coupon-usage\` or a disclosed isolated fixture. Apply itself only reads the current
count; whether it records usage is not a requirement oracle.

## Inventory

| Stage | Count |
|---|---:|
| Stage 2 — Domain partitions | ${count("domain/")} |
| Stage 3 — Security/auth/identity | ${count("security/")} |
| Stage 4 — Schema | ${count("schema/")} |
| Stage 5 — Usage lifecycle | ${count("state/")} |
| **Total AI-generated** | **${rows.length}** |

## Pending stages

- Stage 6: student audits all ${rows.length} rows as VALID, INVALID, or INCOMPLETE and supplies corrections.
- Stage 7: student adds at least five genuinely new cases with “Why AI missed this”.
- Collection/execution: blocked on those human-owned stages; no result or bug claim exists yet.
`;
}

function renderReview(rows) {
  const incomplete = rows.filter((row) => row.oracle === "INCOMPLETE").length;
  const normative = rows.length - incomplete;
  return `# M3 FR-09 Generation Technical Review

This is an AI consistency review, not the student's mandatory Stage 6 verdict.

| Check | Result |
|---|---|
| Minimum AI-generated cases | PASS — ${rows.length} >= 35 |
| Sequential unique IDs | PASS — TC-FR09-001 through TC-FR09-${String(rows.length).padStart(3, "0")} |
| Unique risk labels | PASS — ${rows.length}/${rows.length} |
| Normative vs incomplete oracle | PASS — ${normative} normative, ${incomplete} incomplete |
| Invented success/error status or error schema | PASS — none |
| C3 equality boundary | PASS — equality is a normative success |
| C4 / SEC-02 | PASS — missing, malformed, and expired JWT remain rejection cases |
| C5 lifecycle | PASS — usage is deliberately seeded; apply is not assumed to increment it |
| Body user_id spoofing | PASS — both bypass directions use JWT identity as oracle |
| Undocumented constraints | PASS — caps, negative final, coercion, and integer-only questions are INCOMPLETE |
| Human audit fabrication | PASS — every row is PENDING HUMAN |
| Execution/evidence fabrication | PASS — actual result, evidence, and bug ID are empty |

## Corrections applied during generation review

- Corrected the threshold boundary to \`total_amount >= min_order_amount\`; no strict-\`>\` source behavior was copied into the oracle.
- Separated percent and fixed formula expectations and did not add an undocumented zero floor for \`final_amount\`.
- Kept percent above 100 and wrong-type coercion exploratory instead of reporting validation defects without a requirement.
- Bound C5 to the authenticated JWT user and added two complementary \`user_id\` spoof cases.
- Modeled usage creation through \`POST /api/coupon-usage\`; no case assumes a successful apply consumes a use.
- Kept error status/body unspecified while retaining requirement-backed rejection for C1–C5 and SEC-02.

## Gate still open

Nguyễn Đoàn Xuân Thu must review all rows and create \`audit.md\`, then add at least five student-authored
cases. This technical review cannot supply either human-owned artifact.
`;
}

const finalized = finalize(cases);
validate(finalized);
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "ai-generated.md"), `${renderCases(finalized)}\n`, "utf8");
fs.writeFileSync(path.join(outDir, "generation-stages.md"), renderStages(finalized), "utf8");
fs.writeFileSync(path.join(outDir, "generation-review.md"), renderReview(finalized), "utf8");
fs.writeFileSync(path.join(dataDir, "fr09-cases.json"), `${JSON.stringify(finalized, null, 2)}\n`, "utf8");

console.log(JSON.stringify({ generated: finalized.length, outDir, dataFile: path.join(dataDir, "fr09-cases.json") }, null, 2));
