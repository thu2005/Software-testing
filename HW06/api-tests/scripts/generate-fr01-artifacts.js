const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "../..");
const outDir = path.join(root, "test-cases", "fr01");
const dataDir = path.join(root, "api-tests", "data");

const VALID_PASSWORD = "ValidPass1!";
const BASE = {
  name: "FR01 Test User",
  email: "__UNIQUE__",
  password: VALID_PASSWORD,
};

function tc(category, risk, requirement, inputSummary, options = {}) {
  return {
    category,
    risk,
    requirement,
    inputSummary,
    precondition: options.precondition || "Disposable database; email does not exist",
    body: { ...BASE, ...(options.body || {}) },
    omitFields: options.omitFields || [],
    extraBody: options.extraBody || {},
    oracle: options.oracle || "NORMATIVE",
    expectMode: options.expectMode || "reject",
    expectStatus: options.expectStatus === undefined ? null : options.expectStatus,
    expected: options.expected || "Reject invalid registration; exact error status and schema are unspecified",
    assertions: options.assertions || ["response-received", "no-user-created-on-rejection"],
    executionMode: options.executionMode || "newman",
    setup: options.setup || "unique-email",
    cleanup: options.cleanup || "delete-created-user-if-present",
  };
}

const cases = [
  tc("domain/name", "valid-ascii-name", "FR-01; API spec §1.1", "Valid ASCII full name", {
    expectMode: "success", expectStatus: 200,
    expected: "200 JSON with message 'User registered successfully' and numeric id",
    assertions: ["documented-success-schema", "capture-created-user-id"],
  }),
  tc("domain/name", "empty-name", "FR-01", "name = empty string", { body: { name: "" } }),
  tc("domain/name", "missing-name", "FR-01", "omit name", { omitFields: ["name"] }),
  tc("domain/name", "null-name", "FR-01", "name = null", { body: { name: null } }),
  tc("domain/name", "numeric-name", "FR-01; API spec §1.1", "name = number", { body: { name: 12345 } }),
  tc("domain/name", "very-long-name", "API spec gap", "name length = 301", {
    body: { name: "N".repeat(301) }, oracle: "INCOMPLETE", expectMode: "exploratory",
    expected: "Name maximum length is unspecified; capture behavior without a pass/fail status oracle",
    assertions: ["response-received", "capture-status-and-body"],
  }),
  tc("domain/name", "unicode-name", "FR-01", "Vietnamese and CJK Unicode full name", {
    body: { name: "Nguyễn 智能" }, expectMode: "success", expectStatus: 200,
    expected: "200 documented success; no requirement forbids Unicode names",
    assertions: ["documented-success-schema", "capture-created-user-id"],
  }),
  tc("domain/name", "whitespace-only-name", "FR-01", "name = spaces only", { body: { name: "   " } }),
  tc("domain/name", "special-character-name", "API spec gap", "name contains punctuation", {
    body: { name: "O'Neil-Smith (QA)" }, oracle: "INCOMPLETE", expectMode: "exploratory",
    expected: "Allowed name character set is unspecified; capture behavior",
    assertions: ["response-received", "capture-status-and-body"],
  }),

  tc("domain/email", "empty-email", "FR-01", "email = empty string", { body: { email: "" } }),
  tc("domain/email", "missing-email", "FR-01", "omit email", { omitFields: ["email"] }),
  tc("domain/email", "null-email", "FR-01", "email = null", { body: { email: null } }),
  tc("domain/email", "numeric-email", "FR-01; API spec §1.1", "email = number", { body: { email: 12345 } }),
  tc("domain/email", "email-without-at", "FR-01", "email = userexample.com", { body: { email: "userexample.com" } }),
  tc("domain/email", "email-without-domain", "FR-01", "email = user@", { body: { email: "user@" } }),
  tc("domain/email", "email-without-tld", "FR-01", "email = user@domain", { body: { email: "user@domain" } }),
  tc("domain/email", "email-leading-space", "FR-01", "email has leading space", { body: { email: " user@example.com" } }),
  tc("domain/email", "email-trailing-space", "FR-01", "email has trailing space", { body: { email: "user@example.com " } }),
  tc("domain/email", "very-long-email", "API spec gap", "email length > 320", {
    body: { email: `${"a".repeat(310)}@test.com` }, oracle: "INCOMPLETE", expectMode: "exploratory",
    expected: "Maximum email length is unspecified; capture behavior",
    assertions: ["response-received", "capture-status-and-body"],
  }),
  tc("domain/email", "preexisting-duplicate-email", "FR-01", "email already exists before target request", {
    precondition: "Create one fixture user with the same email in the disposable database",
    setup: "seed-user-same-email", cleanup: "delete-seed-user",
    expected: "Reject because email must be unique; exact error status and body are unspecified",
  }),
  tc("domain/email", "email-case-variant", "API spec gap", "case variant of an existing email", {
    body: { email: "CASE.VARIANT@example.test" }, precondition: "Seed case.variant@example.test",
    setup: "seed-lowercase-email", cleanup: "delete-all-case-variant-users",
    oracle: "INCOMPLETE", expectMode: "exploratory",
    expected: "Email case-normalization and uniqueness semantics are unspecified",
    assertions: ["response-received", "capture-status-and-body", "count-case-variant-users"],
  }),
  tc("domain/email", "email-plus-alias", "API spec gap", "plus-address variant of an existing mailbox", {
    body: { email: "alias+fr01@example.test" }, precondition: "Seed alias@example.test",
    setup: "seed-base-email", cleanup: "delete-created-and-seed-users",
    oracle: "INCOMPLETE", expectMode: "exploratory",
    expected: "Plus-address canonicalization is unspecified",
    assertions: ["response-received", "capture-status-and-body"],
  }),

  tc("domain/password", "empty-password", "FR-01", "password = empty string", { body: { password: "" } }),
  tc("domain/password", "missing-password", "FR-01", "omit password", { omitFields: ["password"] }),
  tc("domain/password", "null-password", "FR-01", "password = null", { body: { password: null } }),
  tc("domain/password", "numeric-password", "FR-01; API spec §1.1", "password = number", { body: { password: 12345678 } }),
  tc("domain/password", "short-password", "FR-01", "password shorter than 8 characters", { body: { password: "Aa1!" } }),
  tc("domain/password", "password-no-uppercase", "FR-01", "password has no uppercase", { body: { password: "password1!" } }),
  tc("domain/password", "password-no-lowercase", "FR-01", "password has no lowercase", { body: { password: "PASSWORD1!" } }),
  tc("domain/password", "password-no-digit", "FR-01", "password has no digit", { body: { password: "Password!" } }),
  tc("domain/password", "password-no-special", "FR-01", "password has no special character", { body: { password: "Password1" } }),
  tc("domain/password", "password-undocumented-special-only", "FR-01", "password uses # but none of @ $ ! % * ? &", {
    body: { password: "Password1#" },
    expected: "Reject because the documented strong-password rule requires at least one special character from @ $ ! % * ? &",
  }),
  tc("domain/password", "password-exact-minimum-length", "FR-01", "valid password at exactly 8 characters", {
    body: { password: "Valid1!a" }, expectMode: "success", expectStatus: 200,
    expected: "200 documented success because all complexity rules are met at the minimum length boundary",
    assertions: ["documented-success-schema", "capture-created-user-id"],
  }),
  tc("domain/password", "password-only-spaces", "FR-01", "password = eight spaces", { body: { password: "        " } }),
  tc("domain/password", "very-long-valid-password", "API spec gap", "password length > 500 and meets minimum complexity", {
    body: { password: `A${"a".repeat(498)}1!` }, oracle: "INCOMPLETE", expectMode: "exploratory",
    expected: "Maximum password length is unspecified; capture behavior",
    assertions: ["response-received", "capture-status-and-body"],
  }),

  tc("contract-gap/confirm-password", "guessed-confirm-field-matching", "FR-01 vs API spec mismatch", "extra confirmPassword matches password", {
    extraBody: { confirmPassword: VALID_PASSWORD }, oracle: "INCOMPLETE", expectMode: "exploratory",
    expected: "README requires confirmation but API spec gives no wire field name; do not use this as a normative pass/fail oracle",
    assertions: ["response-received", "capture-status-and-body"],
  }),
  tc("contract-gap/confirm-password", "guessed-confirm-field-mismatch", "FR-01 vs API spec mismatch", "extra confirmPassword differs", {
    extraBody: { confirmPassword: "Different1!" }, oracle: "INCOMPLETE", expectMode: "exploratory",
    expected: "Field name is guessed, so acceptance/rejection cannot be classified as a backend defect",
    assertions: ["response-received", "capture-status-and-body"],
  }),

  tc("security/SEC-01", "password-not-plaintext-at-rest", "SEC-01", "valid registration plus isolated storage inspection", {
    expectMode: "security", expectStatus: 200, executionMode: "newman-plus-isolated-db-diagnostic",
    expected: "Registration succeeds and stored password is not equal to the supplied plaintext value",
    assertions: ["documented-success-schema", "stored-password-not-equal-input", "record-diagnostic-method"],
  }),
  tc("security/SEC-05", "sql-meta-in-email", "SEC-05", "SQL metacharacters in email", {
    body: { email: "x' OR 1=1 --@example.test" }, expectMode: "security",
    expected: "Input must not alter query structure or unrelated records; exact transport status is unspecified",
    assertions: ["response-received", "database-schema-intact", "unrelated-users-unchanged"],
  }),
  tc("security/SEC-05", "sql-meta-in-name", "SEC-05", "SQL metacharacters in name", {
    body: { name: "'; DROP TABLE users; --" }, expectMode: "security",
    expected: "Input must remain data and must not alter schema; acceptance of the literal name is not itself a failure",
    assertions: ["response-received", "users-table-intact", "cleanup-if-created"],
  }),
  tc("security/SEC-04", "stored-xss-name", "SEC-04 (cross-layer)", "script markup in name", {
    body: { name: "<script>alert(1)</script>" }, oracle: "INCOMPLETE", expectMode: "cross-layer",
    executionMode: "newman-plus-ui-verification",
    expected: "API status is unspecified; if stored and rendered, UI must escape it and must not execute script",
    assertions: ["capture-api-behavior", "verify-ui-escaped-rendering"],
  }),
  tc("security/additional", "password-not-returned", "Additional sensitive-data disclosure check", "valid registration; inspect response", {
    oracle: "INCOMPLETE", expectMode: "success", expectStatus: 200,
    expected: "200 documented success; absence of password-like extra fields is a security check because the specification does not explicitly forbid additional keys",
    assertions: ["documented-success-schema", "response-excludes-password"],
  }),
  tc("security/additional", "registration-role-mass-assignment", "Additional check; SEC-06 is N/A", "extra role = admin", {
    extraBody: { role: "admin" }, oracle: "INCOMPLETE", expectMode: "security",
    executionMode: "newman-plus-role-verification",
    expected: "Registration role contract is unspecified; capture response and verify the created account is not privileged before classifying",
    assertions: ["response-received", "created-user-not-admin", "do-not-label-sec06"],
  }),
  tc("security/auth-boundary", "public-registration-without-jwt", "API spec §1.1", "no Authorization header", {
    expectMode: "success", expectStatus: 200,
    expected: "200 documented success; registration endpoint documents no JWT requirement",
    assertions: ["authorization-header-absent", "documented-success-schema"],
  }),

  tc("schema/success", "json-content-type", "API spec §1.1", "valid request; validate Content-Type", {
    expectMode: "success", expectStatus: 200,
    expected: "200 with JSON Content-Type and parseable JSON body",
    assertions: ["status-200", "content-type-json", "body-parseable-json"],
  }),
  tc("schema/success", "documented-success-fields", "API spec §1.1", "valid request; validate required fields and types", {
    expectMode: "success", expectStatus: 200,
    expected: "message exactly equals documented text and id is numeric; additional keys are not forbidden",
    assertions: ["status-200", "message-exact", "id-number"],
  }),
  tc("schema/error", "duplicate-error-schema-unspecified", "FR-01; API spec gap", "duplicate email; capture error shape", {
    precondition: "Create one fixture user with the same email",
    setup: "seed-user-same-email", cleanup: "delete-seed-user",
    oracle: "INCOMPLETE", expectMode: "reject",
    expected: "Must reject duplicate email, but exact status, Content-Type, keys and message are unspecified",
    assertions: ["status-not-200", "capture-error-status-and-shape", "no-second-user-created"],
  }),

  tc("state/duplicate", "immediate-request-replay", "FR-01 unique email", "send identical valid registration twice", {
    precondition: "Email absent; first request succeeds before replay",
    setup: "register-once-then-replay", cleanup: "delete-first-created-user",
    expectMode: "state", expected: "First request returns 200; replay is rejected because email is now present; replay status/body unspecified",
    assertions: ["first-status-200", "replay-status-not-200", "exactly-one-user-for-email"],
    executionMode: "newman-multi-request",
  }),
  tc("state/persistence", "register-then-login", "FR-01; API spec §1.2", "register then authenticate with same credentials", {
    precondition: "Email absent",
    setup: "unique-email", cleanup: "delete-created-user",
    expectMode: "state", expectStatus: 200,
    expected: "Registration returns 200, then login returns 200 and a token/user object according to login API",
    assertions: ["registration-success", "login-success", "login-identity-matches"],
    executionMode: "newman-multi-request",
  }),
  tc("state/reuse", "delete-then-reregister-email", "API lifecycle gap", "register, delete fixture, then register same email again", {
    precondition: "Admin cleanup capability available only in disposable database",
    setup: "register-then-admin-delete", cleanup: "delete-reregistered-user",
    oracle: "INCOMPLETE", expectMode: "state", expectStatus: null,
    expected: "Email reuse after deletion is not specified; capture behavior without promoting it to a requirement",
    assertions: ["first-registration-success", "delete-fixture-success", "capture-reregistration-result"],
    executionMode: "newman-multi-request",
  }),
];

function finalize(rows) {
  return rows.map((row, index) => {
    const id = `TC-FR01-${String(index + 1).padStart(3, "0")}`;
    const body = { ...row.body, ...row.extraBody };
    if (body.email === "__UNIQUE__") {
      body.email = `fr01.${id.toLowerCase()}.{{runId}}@example.test`;
    }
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
      executionMode: row.executionMode,
      setup: row.setup,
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
    const expectedId = `TC-FR01-${String(index + 1).padStart(3, "0")}`;
    if (row._id !== expectedId) errors.push(`Non-sequential ID: ${row._id}, expected ${expectedId}`);
    if (ids.has(row._id)) errors.push(`Duplicate ID: ${row._id}`);
    if (risks.has(row.risk)) errors.push(`Duplicate risk: ${row.risk}`);
    ids.add(row._id);
    risks.add(row.risk);
    for (const field of ["category", "requirement", "precondition", "expected", "cleanup"]) {
      if (!row[field]) errors.push(`${row._id} missing ${field}`);
    }
    if (row.expectStatus !== null && row.expectStatus !== 200) {
      errors.push(`${row._id} invents undocumented status ${row.expectStatus}`);
    }
    if (row.category.startsWith("contract-gap") && row.oracle !== "INCOMPLETE") {
      errors.push(`${row._id} confirm-password contract gap must be INCOMPLETE`);
    }
    if (row.audit !== "PENDING HUMAN") errors.push(`${row._id} fabricates human audit`);
    if (row.actualResult || row.evidence || row.bugId) errors.push(`${row._id} fabricates execution evidence`);
  });
  if (errors.length) throw new Error(errors.join("\n"));
}

function mdCell(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}

function expectedStatus(row) {
  if (row.expectStatus === 200) return "200";
  if (row.expectMode === "reject") return "Unspecified; must reject";
  return "INCOMPLETE / capture only";
}

function renderCases(rows) {
  const lines = [
    "# AI-Generated Test Cases — FR-01 `POST /api/register`",
    "",
    "> Generated through Stages 1–5 of `api-test-generator`. Human Stage 6 audit is intentionally pending.",
    "> `INCOMPLETE` identifies a missing requirement oracle, not an observed SUT result.",
    "",
    `**AI-generated inventory:** ${rows.length} distinct cases  `,
    "**Student-added inventory:** 0 (Stage 7 not started)  ",
    "**Execution status:** Not run",
    "",
    "| ID | Category | Requirement | Input / risk | Precondition | Expected status | Expected body / postcondition | Cleanup | Audit | Reasoning | Student fix |",
    "|---|---|---|---|---|---|---|---|---|---|---|",
  ];
  for (const row of rows) {
    lines.push(`| ${row._id} | ${mdCell(row.category)} | ${mdCell(row.requirement)} | ${mdCell(row.inputSummary)} | ${mdCell(row.precondition)} | ${mdCell(expectedStatus(row))} | ${mdCell(row.expected)} | ${mdCell(row.cleanup)} | PENDING HUMAN | — | — |`);
  }
  lines.push("", "## Generation boundaries", "",
    "- Exact error status codes and error schemas are not documented and are never invented.",
    "- The README/API mismatch for password confirmation remains `INCOMPLETE`; guessed wire fields are exploratory only.",
    "- SEC-01 storage inspection is restricted to a disposable database and must be disclosed as diagnostic evidence.",
    "- SEC-04 needs a UI rendering check; an API response alone cannot prove safe escaping.",
    "- SEC-06 is not assigned to registration role injection because SEC-06 is specifically about profile update.",
    "- No actual result, evidence, bug ID, or human verdict is recorded before execution/review.", "");
  return lines.join("\n");
}

function renderStages(rows) {
  const counts = rows.reduce((acc, row) => {
    const stage = row.category.startsWith("domain/") ? "Stage 2 — Domain partitions"
      : row.category.startsWith("contract-gap/") ? "Stage 2 — Contract gap"
      : row.category.startsWith("security/") ? "Stage 3 — Security"
      : row.category.startsWith("schema/") ? "Stage 4 — Schema"
      : "Stage 5 — State";
    acc[stage] = (acc[stage] || 0) + 1;
    return acc;
  }, {});
  return `# FR-01 Generation Stages

## Stage 1 — Parse specification

The reviewed contract is in \`contract.md\`. Normative request fields are \`name\`, \`email\`, and
\`password\`; the documented success response is HTTP 200 with string \`message\` equal to
\`User registered successfully\` and a numeric \`id\`. Exact invalid-input statuses and error schemas
are unspecified. README requires password confirmation, but the API specification gives no field name.

## Stage 2 — Domain partitions

- \`name\`: ${rows.filter(r => r.category === "domain/name").length} cases.
- \`email\`: ${rows.filter(r => r.category === "domain/email").length} cases.
- \`password\`: ${rows.filter(r => r.category === "domain/password").length} cases.
- Confirm-password contract gap: ${rows.filter(r => r.category.startsWith("contract-gap/")).length} exploratory \`INCOMPLETE\` cases.

## Stage 3 — Security mapping

- SEC-01: applicable; registration plus isolated storage diagnostic checks plaintext-at-rest risk.
- SEC-02: N/A; registration is documented without JWT and is the public account-entry endpoint.
- SEC-03: N/A; this is not an admin API.
- SEC-04: cross-layer; XSS input can be sent by API, but safe rendering must be checked in the UI.
- SEC-05: applicable; SQL metacharacter cases check that input cannot alter query structure or unrelated data.
- SEC-06: N/A; it applies to profile update, so the additional registration role-injection check is not mislabeled SEC-06.
- SEC-07: N/A; no reset OTP is involved.

Additional checks cover sensitive response disclosure, registration role injection, and the public auth boundary.

## Stage 4 — Schema oracle

Success cases validate status 200, JSON Content-Type, documented message, and numeric id. The duplicate
error schema stays \`INCOMPLETE\` because the specification does not define its status or body.

## Stage 5 — State model

The suite distinguishes a pre-existing duplicate from immediate replay, verifies persistence via login,
and keeps delete-then-reuse exploratory because reuse after deletion is not specified.

## Inventory

| Stage | Count |
|---|---:|
${Object.entries(counts).map(([name, count]) => `| ${name} | ${count} |`).join("\n")}
| **Total AI-generated** | **${rows.length}** |

## Pending stages

- Stage 6: student audits all ${rows.length} rows as VALID, INVALID, or INCOMPLETE and supplies fixes.
- Stage 7: student adds at least five genuinely new cases with “Why AI missed this”.
- Execution: not started; no actual results or bug claims exist yet.
`;
}

function renderReview(rows) {
  const incomplete = rows.filter(row => row.oracle === "INCOMPLETE").length;
  const normative = rows.filter(row => row.oracle === "NORMATIVE").length;
  return `# M2 Generation Technical Review

This is an AI consistency review, not the student's mandatory Stage 6 verdict.

| Check | Result |
|---|---|
| Minimum AI-generated cases | PASS — ${rows.length} >= 35 |
| Sequential unique IDs | PASS — TC-FR01-001 through TC-FR01-${String(rows.length).padStart(3, "0")} |
| Unique risk labels | PASS — ${rows.length}/${rows.length} |
| Normative vs incomplete oracle | PASS — ${normative} normative, ${incomplete} incomplete |
| Invented error status codes | PASS — none |
| Confirm-password mismatch | PASS — both guessed-field cases are INCOMPLETE |
| SEC-01–SEC-07 mapping | PASS — applicable/N/A reasons recorded |
| Human audit fabrication | PASS — every row is PENDING HUMAN |
| Execution/evidence fabrication | PASS — actual result, evidence, and bug ID are empty |
| JSON parse and generator validation | PASS — enforced by \`generate-fr01-artifacts.js\` |

## Corrections applied during generation review

- Did not assign 400, 409, or 422 to invalid/duplicate cases because no such status is documented.
- Did not label registration role injection as SEC-06; it remains a separate additional check.
- Split API-only XSS input from the UI escaping oracle required by SEC-04.
- Kept maximum lengths, email canonicalization, confirm-password wire fields, and delete/reuse behavior exploratory.
- Marked password-field absence from the response as an additional \`INCOMPLETE\` security oracle rather than treating an example body as a closed schema.
- Added distinct exact-minimum-length and undocumented-special-character password partitions after coverage review.
- Separated pre-existing duplicate state from immediate request replay.

## Gate still open

The student must review all rows and create \`audit.md\`. This report cannot supply that human verdict.
`;
}

const finalized = finalize(cases);
validate(finalized);
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "ai-generated.md"), `${renderCases(finalized)}\n`, "utf8");
fs.writeFileSync(path.join(outDir, "generation-stages.md"), renderStages(finalized), "utf8");
fs.writeFileSync(path.join(outDir, "generation-review.md"), renderReview(finalized), "utf8");
fs.writeFileSync(path.join(dataDir, "fr01-cases.json"), `${JSON.stringify(finalized, null, 2)}\n`, "utf8");

console.log(JSON.stringify({ generated: finalized.length, outDir, dataFile: path.join(dataDir, "fr01-cases.json") }, null, 2));
