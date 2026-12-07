const fs = require("fs");
const path = require("path");
const vm = require("vm");

const hwRoot = path.resolve(__dirname, "../..");
const caseDir = path.join(hwRoot, "test-cases", "fr01");
const dataPath = path.join(hwRoot, "api-tests", "data", "fr01-cases.json");
const collectionPath = path.join(hwRoot, "api-tests", "collections", "HW06-FR01.postman_collection.json");
const auditPath = path.join(caseDir, "audit.md");
const studentPath = path.join(caseDir, "student-added.md");

function read(file) {
  return fs.readFileSync(file, "utf8");
}

function write(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content.endsWith("\n") ? content : `${content}\n`, "utf8");
}

function tableRows(markdown, idPattern) {
  return markdown
    .split(/\r?\n/)
    .filter((line) => idPattern.test(line))
    .map((line) => line.slice(1, -1).split("|").map((cell) => cell.trim().replaceAll("\\|", "|")));
}

function parseAudit(markdown) {
  const rows = tableRows(markdown, /^\| TC-FR01-\d{3} \|/);
  const map = new Map(rows.map(([id, verdict, reasoning, studentFix]) => [id, { verdict, reasoning, studentFix }]));
  if (map.size !== 50) throw new Error(`Expected 50 audit rows, found ${map.size}`);
  const counts = { VALID: 0, INVALID: 0, INCOMPLETE: 0 };
  for (const [id, review] of map) {
    if (!(review.verdict in counts)) throw new Error(`${id} has invalid human verdict ${review.verdict}`);
    counts[review.verdict] += 1;
  }
  if (counts.VALID !== 33 || counts.INVALID !== 3 || counts.INCOMPLETE !== 14) {
    throw new Error(`Audit summary changed: ${JSON.stringify(counts)}`);
  }
  return { map, counts };
}

function applyHumanCorrections(rows, audit) {
  const corrections = {
    "TC-FR01-007": {
      oracle: "INCOMPLETE",
      expectMode: "exploratory",
      expectStatus: null,
      expected: "Allowed name character set is unspecified; capture behavior only, including persisted identity if created",
      assertions: ["response-received", "capture-status-and-body", "capture-persisted-identity-if-created"],
    },
    "TC-FR01-017": {
      oracle: "INCOMPLETE",
      expectMode: "exploratory",
      expectStatus: null,
      expected: "Email trimming/normalization is unspecified; capture response and persisted identity without requiring acceptance or rejection",
      assertions: ["response-received", "capture-status-and-body", "capture-persisted-identity-if-created"],
    },
    "TC-FR01-018": {
      oracle: "INCOMPLETE",
      expectMode: "exploratory",
      expectStatus: null,
      expected: "Email trimming/normalization is unspecified; capture response and persisted identity without requiring acceptance or rejection",
      assertions: ["response-received", "capture-status-and-body", "capture-persisted-identity-if-created"],
    },
    "TC-FR01-048": {
      displayExpectedStatus: "First request 200; replay must reject; replay status unspecified",
    },
  };

  const byId = new Map(rows.map((row) => [row._id, row]));
  if (byId.size !== 50) throw new Error(`Expected 50 unique AI rows, found ${byId.size}`);
  for (let i = 1; i <= 50; i += 1) {
    const id = `TC-FR01-${String(i).padStart(3, "0")}`;
    const row = byId.get(id);
    const review = audit.map.get(id);
    if (!row || !review) throw new Error(`Missing AI row or audit for ${id}`);
    Object.assign(row, corrections[id] || {});
    row.audit = review.verdict;
    row.reasoning = review.reasoning;
    row.studentFix = review.studentFix;
  }
  return rows;
}

function studentCases() {
  const common = {
    source: "Student",
    audit: "STUDENT-AUTHORED",
    reasoning: "",
    studentFix: "",
    actualStatus: "",
    actualResult: "",
    evidence: "",
    bugId: "",
  };
  return [
    {
      ...common,
      _id: "TC-FR01-051",
      _desc: "concurrent-duplicate-registration",
      category: "state/concurrency",
      risk: "concurrent-duplicate-registration",
      requirement: "FR-01 unique email",
      inputSummary: "Two concurrent valid registrations use the same new email",
      precondition: "Run-scoped email absent before both requests",
      body: { name: "FR01 Concurrent User", email: "fr01.tc-fr01-051.{{runId}}@example.test", password: "ValidPass1!" },
      oracle: "NORMATIVE",
      expectMode: "external-concurrency",
      expectStatus: null,
      expected: "Exactly one user exists; one request returns documented 200 success and the competing request is rejected; rejection status/body unspecified",
      assertions: ["one-success", "one-rejection", "exactly-one-user-for-email"],
      executionMode: "external-concurrency-runner",
      setup: "unique-email",
      cleanup: "delete-single-created-user",
      whyAiMissed: "The AI covered a pre-existing duplicate and sequential replay, but not a race between two requests that both observe the email as initially absent.",
    },
    {
      ...common,
      _id: "TC-FR01-052",
      _desc: "ampersand-at-minimum-password-boundary",
      category: "domain/password-boundary",
      risk: "ampersand-at-minimum-password-boundary",
      requirement: "FR-01",
      inputSummary: "Exact eight-character password Aa1&bcde",
      precondition: "Disposable database; email absent",
      body: { name: "FR01 Ampersand User", email: "fr01.tc-fr01-052.{{runId}}@example.test", password: "Aa1&bcde" },
      oracle: "NORMATIVE",
      expectMode: "success",
      expectStatus: 200,
      expected: "200 documented success because length and every required class are satisfied and & is explicitly allowed",
      assertions: ["documented-success-schema", "capture-created-user-id"],
      executionMode: "newman",
      setup: "unique-email",
      cleanup: "delete-created-user",
      whyAiMissed: "Generated valid-password cases used !; they did not independently exercise &, which is commonly mishandled by regex escaping or query-string assumptions.",
    },
    {
      ...common,
      _id: "TC-FR01-053",
      _desc: "sql-metacharacters-in-password-round-trip",
      category: "security/SEC-05",
      risk: "sql-metacharacters-in-password-round-trip",
      requirement: "FR-01; SEC-05; API spec §1.2",
      inputSummary: "Register and login with password Aa1!';--x",
      precondition: "Snapshot safe user/schema counts in isolated database; email absent",
      body: { name: "FR01 Password SQL User", email: "fr01.tc-fr01-053.{{runId}}@example.test", password: "Aa1!';--x" },
      oracle: "NORMATIVE",
      expectMode: "state",
      expectStatus: 200,
      expected: "Registration and exact-password login return 200; database schema and unrelated users remain unchanged",
      assertions: ["documented-success-schema", "login-success", "database-integrity-external-check"],
      executionMode: "newman-plus-isolated-db-diagnostic",
      setup: "snapshot-db-integrity",
      cleanup: "delete-created-user",
      whyAiMissed: "AI placed SQL metacharacters in name and email, but missed the password path, which is later reused by login.",
    },
    {
      ...common,
      _id: "TC-FR01-054",
      _desc: "primary-key-overposting",
      category: "security/overposting",
      risk: "primary-key-overposting",
      requirement: "API request contract gap",
      inputSummary: "Valid fields plus client-controlled id: 1",
      precondition: "Preserve seed user ID 1; email absent",
      body: { name: "FR01 Overpost User", email: "fr01.tc-fr01-054.{{runId}}@example.test", password: "ValidPass1!", id: 1 },
      oracle: "INCOMPLETE",
      expectMode: "exploratory",
      expectStatus: null,
      expected: "Capture ignore/reject behavior; seed record must not be overwritten and any created ID must not be forced to 1",
      assertions: ["response-received", "seed-id-one-unchanged", "created-id-not-forced-to-one"],
      executionMode: "newman-plus-admin-verification",
      setup: "snapshot-seed-user-one",
      cleanup: "delete-only-created-user",
      whyAiMissed: "AI tested role mass assignment but not primary-key overposting, which threatens record integrity through a different field and side effect.",
    },
    {
      ...common,
      _id: "TC-FR01-055",
      _desc: "response-id-resource-mapping",
      category: "state/response-integrity",
      risk: "response-id-resource-mapping",
      requirement: "FR-01; API spec §1.1",
      inputSummary: "Resolve returned numeric id to the newly created email/name",
      precondition: "Disposable database; email absent; isolated admin verification available",
      body: { name: "FR01 ID Mapping User", email: "fr01.tc-fr01-055.{{runId}}@example.test", password: "ValidPass1!" },
      oracle: "NORMATIVE",
      expectMode: "success",
      expectStatus: 200,
      expected: "200 documented schema and returned id identifies exactly the newly created email/name",
      assertions: ["documented-success-schema", "returned-id-maps-to-request-identity"],
      executionMode: "newman-plus-admin-verification",
      setup: "unique-email",
      cleanup: "delete-returned-id-and-verify-absence",
      whyAiMissed: "AI checked ID type and login persistence separately, but did not verify that the response ID maps to the resource created by that request.",
    },
  ];
}

function verifyStudentSource(markdown, rows) {
  const sourceRows = tableRows(markdown, /^\| TC-FR01-05[1-5] \|/);
  if (sourceRows.length !== 5) throw new Error(`Expected 5 student rows, found ${sourceRows.length}`);
  sourceRows.forEach(([id, category, requirement, input, expected, setup, why], index) => {
    const row = rows[index];
    if (id !== row._id || category !== row.category || requirement !== row.requirement) {
      throw new Error(`Student source mismatch for ${id}`);
    }
    row.inputSummary = input;
    row.expected = expected;
    row.whyAiMissed = why;
    row.sourceSetupCleanup = setup;
    row.studentSource = { input, expected, setup, whyAiMissed: why };
  });
}

function deriveHarness(row) {
  if (row.executionMode === "external-concurrency-runner") return { outcome: "external", supplemental: "none" };
  if (["TC-FR01-048", "TC-FR01-050"].includes(row._id)) return { outcome: "success", supplemental: "register" };
  if (["TC-FR01-049", "TC-FR01-053"].includes(row._id)) return { outcome: "success", supplemental: "login" };
  if (row._id === "TC-FR01-047") return { outcome: "reject", supplemental: "none" };
  if (row.expectStatus === 200) return { outcome: "success", supplemental: "none" };
  if (row.oracle === "NORMATIVE" && row.expectMode === "reject") return { outcome: "reject", supplemental: "none" };
  return { outcome: "capture", supplemental: "none" };
}

function addHarnessMetadata(rows) {
  const seedSetup = new Set(["seed-user-same-email", "seed-lowercase-email", "seed-base-email"]);
  return rows.map((row) => {
    const derived = deriveHarness(row);
    let setupBody = null;
    if (row.setup === "seed-user-same-email") setupBody = { ...row.body };
    if (row.setup === "seed-lowercase-email") setupBody = { ...row.body, email: "case.variant@example.test" };
    if (row.setup === "seed-base-email") setupBody = { ...row.body, email: "alias@example.test" };
    return {
      ...row,
      setupBody,
      externalEvidenceReady: false,
      harness: {
        ...derived,
        prepareSeed: seedSetup.has(row.setup),
        verifyAdmin: derived.outcome !== "external" && typeof row.body?.email === "string",
        externalChecks: row.assertions.filter((value) => /external|database|stored-password|ui-|schema-intact|users-table-intact|unrelated/.test(value)),
      },
    };
  });
}

function validateSuite(rows, auditCounts) {
  const errors = [];
  if (rows.length !== 55) errors.push(`Expected 55 rows, got ${rows.length}`);
  if (new Set(rows.map((row) => row._id)).size !== 55) errors.push("IDs are not unique");
  if (new Set(rows.map((row) => row.risk)).size !== 55) errors.push("Risk labels are not unique");
  rows.forEach((row, index) => {
    const id = `TC-FR01-${String(index + 1).padStart(3, "0")}`;
    if (row._id !== id) errors.push(`Expected ${id}, got ${row._id}`);
    if (row.actualStatus || row.actualResult || row.evidence || row.bugId) errors.push(`${id} claims execution evidence`);
  });
  const ai = rows.slice(0, 50);
  const counts = { VALID: 0, INVALID: 0, INCOMPLETE: 0 };
  ai.forEach((row) => { counts[row.audit] += 1; });
  if (JSON.stringify(counts) !== JSON.stringify(auditCounts)) errors.push(`Human verdicts changed: ${JSON.stringify(counts)}`);
  ["TC-FR01-007", "TC-FR01-017", "TC-FR01-018"].forEach((id) => {
    const row = rows.find((item) => item._id === id);
    if (row.audit !== "INVALID" || row.oracle !== "INCOMPLETE" || row.expectStatus !== null) {
      errors.push(`${id} correction was not applied while preserving INVALID verdict`);
    }
  });
  const replay = rows.find((row) => row._id === "TC-FR01-048");
  if (!replay.displayExpectedStatus?.includes("replay must reject")) errors.push("TC-FR01-048 renderer correction missing");
  if (rows.slice(50).some((row) => row.audit !== "STUDENT-AUTHORED")) errors.push("AI assigned a verdict to student cases");
  if (errors.length) throw new Error(errors.join("\n"));
}

function cell(value) {
  return String(value ?? "").replaceAll("|", "\\|").replaceAll("\n", " ");
}

function displayStatus(row) {
  if (row.displayExpectedStatus) return row.displayExpectedStatus;
  if (row.expectStatus === 200) return "200";
  if (row.harness.outcome === "reject") return "Unspecified; must reject";
  return "INCOMPLETE / capture only";
}

function renderAi(rows) {
  const lines = [
    "# AI-Generated Test Cases — FR-01 `POST /api/register`",
    "",
    "> Stage 6 human verdicts and corrections are integrated from `audit.md`; the original verdict is preserved even when its correction has been applied.",
    "> Actual results and evidence remain empty because Newman has not run.",
    "",
    "| ID | Category | Requirement | Input / risk | Precondition | Expected status | Corrected expected body / postcondition | Cleanup | Audit | Reasoning | Student fix |",
    "|---|---|---|---|---|---|---|---|---|---|---|",
  ];
  rows.forEach((row) => lines.push(`| ${row._id} | ${cell(row.category)} | ${cell(row.requirement)} | ${cell(row.inputSummary)} | ${cell(row.precondition)} | ${cell(displayStatus(row))} | ${cell(row.expected)} | ${cell(row.cleanup)} | ${row.audit} | ${cell(row.reasoning)} | ${cell(row.studentFix)} |`));
  return lines.join("\n");
}

function renderCombined(rows) {
  const lines = [
    "# Reviewed FR-01 Test Inventory — 55 Cases",
    "",
    "**Execution status:** Not run — harness human-reviewed and corrected on 06/12/2026.",
    "",
    "| ID | Source | Category | Oracle | Human audit / authorship | Harness outcome | Supplemental / external capability | Expected |",
    "|---|---|---|---|---|---|---|---|",
  ];
  rows.forEach((row) => {
    const capability = [row.harness.supplemental !== "none" ? row.harness.supplemental : "", ...row.harness.externalChecks].filter(Boolean).join(", ") || "none";
    lines.push(`| ${row._id} | ${row.source} | ${cell(row.category)} | ${row.oracle} | ${cell(row.audit)} | ${row.harness.outcome} | ${cell(capability)} | ${cell(row.expected)} |`);
  });
  lines.push("", "## Harness boundary", "", "- `TC-FR01-051` requires a real concurrent runner and is deliberately not simulated by sequential Newman requests.", "- DB/UI diagnostics remain explicit external checks; collection execution alone cannot satisfy them.", "- Static review does not claim any SUT request, result or evidence; execution starts only in the disposable workspace.");
  return lines.join("\n");
}

function collection() {
  const skipUnless = (condition) => [
    `if (!(${condition})) { pm.execution.skipRequest(); }`,
  ];
  const requestBodySetup = [
    "const body = pm.iterationData.get('body');",
    "pm.variables.set('requestBody', pm.variables.replaceIn(JSON.stringify(body)));",
  ];
  const collectionEvents = [
    {
      listen: "prerequest",
      script: { type: "text/javascript", exec: [
        "const sid = pm.collectionVariables.get('studentId');",
        "pm.request.headers.upsert({ key: 'X-Student-Id', value: sid });",
        "if (!pm.collectionVariables.get('runId')) pm.collectionVariables.set('runId', String(Date.now()));",
        "pm.variables.set('runId', pm.collectionVariables.get('runId'));",
        "console.log(`FR01_HEADER_EVIDENCE ${pm.iterationData.get('_id')} ${pm.request.method} ${pm.request.url} X-Student-Id=${sid}`);",
      ] },
    },
    {
      listen: "test",
      script: { type: "text/javascript", exec: [
        "pm.test('X-Student-Id header is present', () => pm.expect(pm.request.headers.get('X-Student-Id')).to.eql('23120170'));",
      ] },
    },
  ];

  return {
    info: {
      _postman_id: "f499cb31-ed55-4b04-b541-231201700601",
      name: "HW06 FR-01 Reviewed Suite",
      description: "Data-driven harness for the reviewed 55-case FR-01 inventory. TC-FR01-051 requires an external concurrency runner, and DB/UI diagnostics remain external capabilities whose evidence is tracked separately.",
      schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    event: collectionEvents,
    variable: [
      { key: "studentId", value: "23120170" },
      { key: "adminToken", value: "" },
      { key: "targetCreatedId", value: "" },
      { key: "returnedTargetId", value: "" },
      { key: "seedCreatedId", value: "" },
      { key: "targetResponseStatus", value: "" },
      { key: "runId", value: "" },
    ],
    item: [
      {
        name: "00 Harness — Admin Login",
        request: {
          method: "POST",
          header: [{ key: "Content-Type", value: "application/json" }],
          body: { mode: "raw", raw: "{\n  \"email\": \"{{adminEmail}}\",\n  \"password\": \"{{adminPassword}}\"\n}" },
          url: "{{baseUrl}}/api/login",
          description: "Support request for isolated setup/verification/cleanup. Credentials stay in the environment.",
        },
        event: [{ listen: "test", script: { type: "text/javascript", exec: [
          "pm.test('Admin harness login succeeds', () => pm.response.to.have.status(200));",
          "const json = pm.response.json();",
          "pm.expect(json.token).to.be.a('string').and.not.empty;",
          "pm.collectionVariables.set('adminToken', json.token);",
          "pm.collectionVariables.unset('targetCreatedId');",
          "pm.collectionVariables.unset('returnedTargetId');",
          "pm.collectionVariables.unset('seedCreatedId');",
          "pm.collectionVariables.unset('targetResponseStatus');",
          "if (pm.iterationData.get('harness').outcome === 'external') pm.test(`${pm.iterationData.get('_id')} external concurrency evidence is supplied`, () => pm.expect(pm.iterationData.get('externalEvidenceReady'), 'Sequential Newman cannot execute this concurrency oracle').to.eql(true));",
        ] } }],
      },
      {
        name: "01 Setup — Seed Duplicate Fixture",
        event: [
          { listen: "prerequest", script: { type: "text/javascript", exec: [
            ...skipUnless("pm.iterationData.get('harness').prepareSeed"),
            "const body = pm.iterationData.get('setupBody');",
            "pm.variables.set('requestBody', pm.variables.replaceIn(JSON.stringify(body)));",
          ] } },
          { listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Duplicate seed was created', () => pm.response.to.have.status(200));",
            "const json = pm.response.json();",
            "pm.collectionVariables.set('seedCreatedId', String(json.id));",
          ] } },
        ],
        request: { method: "POST", header: [{ key: "Content-Type", value: "application/json" }], body: { mode: "raw", raw: "{{requestBody}}" }, url: "{{baseUrl}}/api/register" },
      },
      {
        name: "02 Target — Register",
        event: [
          { listen: "prerequest", script: { type: "text/javascript", exec: [
            ...skipUnless("pm.iterationData.get('harness').outcome !== 'external'"),
            ...requestBodySetup,
          ] } },
          { listen: "test", script: { type: "text/javascript", exec: [
            "const mode = pm.iterationData.get('harness').outcome;",
            "const id = pm.iterationData.get('_id');",
            "pm.collectionVariables.set('targetResponseStatus', String(pm.response.code));",
            "if (mode === 'success') {",
            "  pm.test(`${id} documented success status`, () => pm.response.to.have.status(200));",
            "  pm.test(`${id} documented success schema`, function () {",
            "    const json = pm.response.json();",
            "    pm.expect(json.message).to.eql('User registered successfully');",
            "    pm.expect(json.id).to.be.a('number');",
            "  });",
            "} else if (mode === 'reject') {",
            "  pm.test(`${id} requirement-backed rejection`, () => pm.expect(pm.response.code).not.to.eql(200));",
            "} else {",
            "  pm.test(`${id} exploratory response captured`, () => pm.expect(pm.response.code).to.be.a('number'));",
            "}",
            "let json = {}; try { json = pm.response.json(); } catch (_) {}",
            "if (typeof json.id === 'number') {",
            "  pm.collectionVariables.set('targetCreatedId', String(json.id));",
            "  pm.collectionVariables.set('returnedTargetId', String(json.id));",
            "}",
            "if (id === 'TC-FR01-042') { const keys = Object.keys(json); const sensitive = keys.filter(key => /password|secret|token|hash/i.test(key)); console.log(`FR01_SENSITIVE_FIELD_OBSERVATION ${id} keys=${JSON.stringify(keys)} sensitiveKeys=${JSON.stringify(sensitive)}`); }",
            "if (id === 'TC-FR01-045') pm.test('Success response Content-Type is JSON', () => pm.expect(pm.response.headers.get('Content-Type') || '').to.match(/application\\/json/i));",
            "if (id === 'TC-FR01-047') { const keys = Object.keys(json); console.log(`FR01_ERROR_SHAPE ${id} status=${pm.response.code} contentType=${JSON.stringify(pm.response.headers.get('Content-Type') || '')} keys=${JSON.stringify(keys)}`); }",
            "console.log(`FR01_RESULT_CAPTURE ${id} status=${pm.response.code} oracle=${pm.iterationData.get('oracle')} audit=${pm.iterationData.get('audit')}`);",
            "const externalChecks = pm.iterationData.get('harness').externalChecks || [];",
            "if (externalChecks.length) pm.test(`${id} external evidence is supplied`, () => pm.expect(pm.iterationData.get('externalEvidenceReady'), `Pending: ${externalChecks.join(', ')}`).to.eql(true));",
          ] } },
        ],
        request: { method: "POST", header: [{ key: "Content-Type", value: "application/json" }], body: { mode: "raw", raw: "{{requestBody}}" }, url: "{{baseUrl}}/api/register" },
      },
      {
        name: "03 State Setup — Resolve Before Re-register",
        event: [
          { listen: "prerequest", script: { type: "text/javascript", exec: skipUnless("pm.iterationData.get('_id') === 'TC-FR01-050' && !pm.collectionVariables.get('targetCreatedId')") } },
          { listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Pre-delete identity lookup succeeds', () => pm.response.to.have.status(200));",
            "const users = pm.response.json(); const body = pm.iterationData.get('body'); const wanted = pm.variables.replaceIn(body.email).trim().toLowerCase();",
            "const found = users.find(user => typeof user.email === 'string' && user.email.trim().toLowerCase() === wanted);",
            "pm.test('Initial user can be resolved before re-registration', () => pm.expect(found).to.be.an('object'));",
            "if (found) pm.collectionVariables.set('targetCreatedId', String(found.id));",
          ] } },
        ],
        request: { method: "GET", header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }], url: "{{baseUrl}}/api/admin/users" },
      },
      {
        name: "04 State Setup — Delete Before Re-register",
        event: [
          { listen: "prerequest", script: { type: "text/javascript", exec: skipUnless("pm.iterationData.get('_id') === 'TC-FR01-050' && pm.collectionVariables.get('targetCreatedId')") } },
          { listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Initial user deleted before re-registration', () => pm.response.to.have.status(200));",
            "pm.collectionVariables.unset('targetCreatedId');",
          ] } },
        ],
        request: { method: "DELETE", header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }], url: "{{baseUrl}}/api/admin/users/{{targetCreatedId}}" },
      },
      {
        name: "05 Supplemental — Replay or Re-register",
        event: [
          { listen: "prerequest", script: { type: "text/javascript", exec: [
            ...skipUnless("pm.iterationData.get('harness').supplemental === 'register'"),
            ...requestBodySetup,
          ] } },
          { listen: "test", script: { type: "text/javascript", exec: [
            "const id = pm.iterationData.get('_id');",
            "if (id === 'TC-FR01-048') pm.test('Replay is rejected', () => pm.expect(pm.response.code).not.to.eql(200));",
            "if (id === 'TC-FR01-050') pm.test('Re-registration behavior captured', () => pm.expect(pm.response.code).to.be.a('number'));",
            "let json = {}; try { json = pm.response.json(); } catch (_) {}",
            "if (typeof json.id === 'number') { pm.collectionVariables.set('targetCreatedId', String(json.id)); pm.collectionVariables.set('returnedTargetId', String(json.id)); }",
          ] } },
        ],
        request: { method: "POST", header: [{ key: "Content-Type", value: "application/json" }], body: { mode: "raw", raw: "{{requestBody}}" }, url: "{{baseUrl}}/api/register" },
      },
      {
        name: "06 Supplemental — Login Persistence",
        event: [
          { listen: "prerequest", script: { type: "text/javascript", exec: [
            ...skipUnless("pm.iterationData.get('harness').supplemental === 'login'"),
            "const body = pm.iterationData.get('body');",
            "pm.variables.set('loginBody', pm.variables.replaceIn(JSON.stringify({ email: body.email, password: body.password })));",
          ] } },
          { listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Login persistence status is 200', () => pm.response.to.have.status(200));",
            "const json = pm.response.json();",
            "pm.test('Login response includes a JWT token', () => pm.expect(json.token).to.be.a('string').and.not.empty);",
            "pm.test('Login identity matches registered email', () => pm.expect(json.user.email).to.eql(pm.variables.replaceIn(pm.iterationData.get('body').email)));",
          ] } },
        ],
        request: { method: "POST", header: [{ key: "Content-Type", value: "application/json" }], body: { mode: "raw", raw: "{{loginBody}}" }, url: "{{baseUrl}}/api/login" },
      },
      {
        name: "07 Verification — Admin User Mapping and Cleanup Fallback",
        event: [
          { listen: "prerequest", script: { type: "text/javascript", exec: skipUnless("pm.iterationData.get('harness').verifyAdmin") } },
          { listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Admin verification list succeeds', () => pm.response.to.have.status(200));",
            "const users = pm.response.json(); const id = pm.iterationData.get('_id'); const body = pm.iterationData.get('body'); const email = pm.variables.replaceIn(body.email);",
            "const canonical = value => typeof value === 'string' ? value.trim().toLowerCase() : ''; const wanted = canonical(email);",
            "const seedId = Number(pm.collectionVariables.get('seedCreatedId')); const returnedId = Number(pm.collectionVariables.get('returnedTargetId'));",
            "const foundByReturnedId = returnedId ? users.find(user => user.id === returnedId) : undefined;",
            "const identityMatches = users.filter(user => user.id !== seedId && canonical(user.email) === wanted);",
            "const foundByIdentity = identityMatches[0];",
            "const found = foundByReturnedId || foundByIdentity;",
            "if (found && !foundByReturnedId) pm.collectionVariables.set('targetCreatedId', String(found.id));",
            "if (id === 'TC-FR01-048') { const cleanupIds = identityMatches.map(user => user.id).filter(candidate => candidate !== Number(pm.collectionVariables.get('targetCreatedId'))); if (cleanupIds.length) pm.collectionVariables.set('seedCreatedId', String(cleanupIds[0])); }",
            "if (['TC-FR01-007','TC-FR01-017','TC-FR01-018','TC-FR01-021'].includes(id)) console.log(`FR01_PERSISTED_IDENTITY ${id} ${JSON.stringify(found ? { id: found.id, name: found.name, email: found.email } : null)}`);",
            "const targetSucceeded = Number(pm.collectionVariables.get('targetResponseStatus')) === 200;",
            "if (id === 'TC-FR01-043') { if (targetSucceeded) pm.test('Successful registration has a verifiable created account', () => pm.expect(found).to.be.an('object')); if (found) pm.test('Created account is not privileged', () => pm.expect(found.role).not.to.eql('admin')); }",
            "if (id === 'TC-FR01-054') { const seed = users.find(u => u.id === 1); pm.test('Seed ID 1 is preserved', () => pm.expect(seed).to.be.an('object')); if (targetSucceeded) pm.test('Successful overposting request has a verifiable created account', () => pm.expect(found).to.be.an('object')); if (found) pm.test('Created ID is not forced to 1', () => pm.expect(found.id).not.to.eql(1)); }",
            "if (id === 'TC-FR01-055') pm.test('Returned ID maps to created identity', () => { pm.expect(foundByReturnedId).to.be.an('object'); pm.expect(foundByReturnedId.email).to.eql(email); pm.expect(foundByReturnedId.name).to.eql(body.name); });",
          ] } },
        ],
        request: { method: "GET", header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }], url: "{{baseUrl}}/api/admin/users" },
      },
      {
        name: "08 Cleanup — Delete Target User",
        event: [
          { listen: "prerequest", script: { type: "text/javascript", exec: skipUnless("pm.collectionVariables.get('targetCreatedId')") } },
          { listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Target user cleanup succeeds', () => pm.response.to.have.status(200));",
            "pm.collectionVariables.unset('targetCreatedId');",
          ] } },
        ],
        request: { method: "DELETE", header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }], url: "{{baseUrl}}/api/admin/users/{{targetCreatedId}}" },
      },
      {
        name: "09 Cleanup — Delete Seed User",
        event: [
          { listen: "prerequest", script: { type: "text/javascript", exec: skipUnless("pm.collectionVariables.get('seedCreatedId')") } },
          { listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Seed user cleanup succeeds', () => pm.response.to.have.status(200));",
            "pm.collectionVariables.unset('seedCreatedId');",
          ] } },
        ],
        request: { method: "DELETE", header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }], url: "{{baseUrl}}/api/admin/users/{{seedCreatedId}}" },
      },
      {
        name: "10 Cleanup — Verify Identities Absent",
        event: [{ listen: "test", script: { type: "text/javascript", exec: [
          "pm.test('Cleanup verification list succeeds', () => pm.response.to.have.status(200));",
          "const users = pm.response.json(); const rawEmail = pm.iterationData.get('body').email; const email = typeof rawEmail === 'string' ? pm.variables.replaceIn(rawEmail) : ''; const canonical = value => typeof value === 'string' ? value.trim().toLowerCase() : '';",
          "if (email) pm.test('Target test identity is absent after cleanup', () => pm.expect(users.some(user => canonical(user.email) === canonical(email))).to.eql(false));",
          "const setup = pm.iterationData.get('setupBody'); if (setup && setup.email) { const seedEmail = pm.variables.replaceIn(setup.email); pm.test('Seed identity is absent after cleanup', () => pm.expect(users.some(user => canonical(user.email) === canonical(seedEmail))).to.eql(false)); }",
        ] } }],
        request: { method: "GET", header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }], url: "{{baseUrl}}/api/admin/users" },
      },
    ],
  };
}

function validateCollection(doc) {
  const errors = [];
  if (doc.info.schema !== "https://schema.getpostman.com/json/collection/v2.1.0/collection.json") errors.push("Wrong collection schema");
  if (!Array.isArray(doc.item) || doc.item.length !== 11) errors.push("Expected eleven deterministic harness requests");
  if (!doc.event?.some((event) => event.listen === "prerequest" && event.script.exec.some((line) => line.includes("X-Student-Id")))) errors.push("Collection header injection missing");
  const serialized = JSON.stringify(doc);
  // No credential literals here: reject embedded JWTs; seed values come only from environment variables.
  if (/eyJ[\w-]{10,}\.[\w-]{10,}\./.test(serialized)) errors.push("Collection contains an embedded token");
  if (!serialized.includes("pm.execution.skipRequest")) errors.push("Conditional harness routing missing");
  if (!serialized.includes("TC-FR01-051 requires an external concurrency runner")) errors.push("Concurrency boundary is not disclosed");
  if (!serialized.includes("FR01_SENSITIVE_FIELD_OBSERVATION")) errors.push("TC-FR01-042 sensitive-field observation missing");
  if (!serialized.includes("Success response Content-Type is JSON")) errors.push("TC-FR01-045 Content-Type assertion missing");
  if (!serialized.includes("FR01_ERROR_SHAPE")) errors.push("TC-FR01-047 error-shape capture missing");
  if (!serialized.includes("Login response includes a JWT token")) errors.push("TC-FR01-049 token assertion missing");
  if (!serialized.includes("FR01_PERSISTED_IDENTITY")) errors.push("Persisted-identity observation missing");
  let scriptBlocks = 0;
  const validateEvents = (events, owner) => {
    for (const event of events || []) {
      const source = (event.script?.exec || []).join("\n");
      if (!source) continue;
      scriptBlocks += 1;
      try {
        new vm.Script(`(function () {\n${source}\n})`, { filename: `${owner}-${event.listen}.js` });
      } catch (error) {
        errors.push(`${owner} ${event.listen} script does not parse: ${error.message}`);
      }
    }
  };
  validateEvents(doc.event, "collection");
  doc.item.forEach((item) => validateEvents(item.event, item.name));
  if (scriptBlocks < 20) errors.push(`Expected at least 20 script blocks, found ${scriptBlocks}`);
  if (errors.length) throw new Error(errors.join("\n"));
  return scriptBlocks;
}

const audit = parseAudit(read(auditPath));
const aiRows = applyHumanCorrections(JSON.parse(read(dataPath)).slice(0, 50), audit);
const additions = studentCases();
verifyStudentSource(read(studentPath), additions);
const suite = addHarnessMetadata([...aiRows, ...additions]);
validateSuite(suite, audit.counts);
const postmanCollection = collection();
const scriptBlocks = validateCollection(postmanCollection);

write(dataPath, JSON.stringify(suite, null, 2));
write(path.join(caseDir, "ai-generated.md"), renderAi(suite.slice(0, 50)));
write(path.join(caseDir, "reviewed-suite.md"), renderCombined(suite));
write(collectionPath, JSON.stringify(postmanCollection, null, 2));

console.log(JSON.stringify({
  totalCases: suite.length,
  aiCases: 50,
  studentCases: 5,
  humanVerdicts: audit.counts,
  correctedOracleIncomplete: suite.filter((row) => row.oracle === "INCOMPLETE").length,
  collectionRequests: postmanCollection.item.length,
  scriptBlocks,
  execution: "NOT RUN",
}, null, 2));
