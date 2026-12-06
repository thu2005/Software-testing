const fs = require("fs");
const path = require("path");

const hwRoot = path.resolve(__dirname, "../..");
const dataPath = path.join(hwRoot, "api-tests/data/fr01-cases.json");
const rawPath = path.join(hwRoot, ".runtime/private-evidence/m2-fr01.raw.json");
const reportDir = path.join(hwRoot, "newman/reports/fr01");
const externalDir = path.join(reportDir, "external");
const xlsx = require(path.join(hwRoot, ".runtime/newman/node_modules/xlsx"));

const cases = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const raw = JSON.parse(fs.readFileSync(rawPath, "utf8"));

const externalFiles = {
  "TC-FR01-038": "tc-fr01-038.json",
  "TC-FR01-039": "tc-fr01-039.json",
  "TC-FR01-040": "tc-fr01-040.json",
  "TC-FR01-051": "tc-fr01-051.json",
  "TC-FR01-053": "tc-fr01-053.json",
};

function externalEvidence(id) {
  const file = externalFiles[id];
  if (!file) return null;
  return JSON.parse(fs.readFileSync(path.join(externalDir, file), "utf8"));
}

function bugId(id) {
  const numeric = Number(id.slice(-3));
  if ([20, 47, 48, 51].includes(numeric)) return "BUG-FR01-006";
  if (numeric === 38) return "BUG-FR01-007";
  if ([2, 3, 4, 5, 8, 10, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 34].includes(numeric)) return "BUG-FR01-005";
  return "";
}

const issueUrls = {
  "BUG-FR01-005": "https://github.com/thu2005/CSC13003_eshop/issues/66",
  "BUG-FR01-006": "https://github.com/thu2005/CSC13003_eshop/issues/67",
  "BUG-FR01-007": "https://github.com/thu2005/CSC13003_eshop/issues/68",
};

const results = cases.map((testCase, index) => {
  const executions = raw.run.executions.filter((item) => item.cursor.iteration === index);
  const target = executions.find((item) => item.item?.name === "02 Target — Register");
  const newmanFailures = raw.run.failures
    .filter((failure) => failure.cursor.iteration === index)
    .map((failure) => ({ test: failure.error.test, message: failure.error.message, request: failure.source?.name || "" }));
  const external = externalEvidence(testCase._id);
  const externalPassed = external
    ? (testCase._id === "TC-FR01-051" ? external.passed : external.verification?.passed)
    : null;
  const pendingUi = testCase._id === "TC-FR01-041";
  const failed = newmanFailures.length > 0 && !pendingUi || externalPassed === false;
  const outcome = pendingUi ? "INCOMPLETE" : failed ? "FAIL" : "PASS";
  const evidence = ["newman/reports/fr01/fr01-newman-console.txt", "newman/reports/fr01/fr01-newman-report.html"];
  if (externalFiles[testCase._id]) evidence.push(`newman/reports/fr01/external/${externalFiles[testCase._id]}`);
  const mappedBugId = bugId(testCase._id);
  return {
    caseId: testCase._id,
    source: testCase.source,
    category: testCase.category,
    risk: testCase.risk,
    requirement: testCase.requirement,
    audit: testCase.audit,
    oracle: testCase.oracle,
    outcome,
    targetStatus: target?.response?.code ?? null,
    newmanFailures,
    externalPassed,
    bugId: mappedBugId,
    issueUrl: issueUrls[mappedBugId] || "",
    evidence,
  };
});

const stats = raw.run.stats;
const sanitized = {
  run: "M2-FR01-20261206",
  studentId: "23120170",
  collection: "api-tests/collections/HW06-FR01.postman_collection.json",
  data: "55-case reviewed execution copy; external readiness enabled only after real adapter output",
  timings: raw.run.timings,
  stats: {
    iterations: stats.iterations,
    requests: stats.requests,
    assertions: stats.assertions,
    prerequestScripts: stats.prerequestScripts,
    testScripts: stats.testScripts,
  },
  executions: raw.run.executions.map((execution) => ({
    iteration: execution.cursor.iteration + 1,
    request: execution.item?.name || "",
    method: execution.request?.method || "",
    url: execution.request?.url?.path ? `/${execution.request.url.path.join("/")}` : "",
    status: execution.response?.code ?? null,
    studentHeaderPresent: execution.request?.header?.some?.((header) => header.key.toLowerCase() === "x-student-id" && header.value === "23120170") || false,
    assertions: (execution.assertions || []).map((assertion) => ({ assertion: assertion.assertion, passed: !assertion.error })),
  })),
  failures: raw.run.failures.map((failure) => ({
    iteration: failure.cursor.iteration + 1,
    caseId: cases[failure.cursor.iteration]._id,
    request: failure.source?.name || "",
    test: failure.error.test,
    message: failure.error.message,
  })),
};

fs.writeFileSync(path.join(reportDir, "fr01-newman-sanitized.json"), `${JSON.stringify(sanitized, null, 2)}\n`, "utf8");
fs.writeFileSync(path.join(reportDir, "fr01-case-results.json"), `${JSON.stringify(results, null, 2)}\n`, "utf8");

const rows = results.map((result) => {
  const testCase = cases.find((item) => item._id === result.caseId);
  return {
    "Case ID": result.caseId,
    Source: result.source,
    Category: result.category,
    Risk: result.risk,
    Requirement: result.requirement,
    "Input summary": testCase.inputSummary,
    Precondition: testCase.precondition,
    "Expected result": testCase.expected,
    "Human audit": result.audit,
    Oracle: result.oracle,
    "Execution outcome": result.outcome,
    "Target HTTP status": result.targetStatus ?? "N/A",
    "Failure detail": result.newmanFailures.map((failure) => `${failure.test}: ${failure.message}`).join(" | "),
    "External check": result.externalPassed === null ? "N/A" : String(result.externalPassed).toUpperCase(),
    "Bug ID": result.bugId,
    "GitHub Issue": result.issueUrl,
    Evidence: result.evidence.join("; "),
  };
});
const workbook = xlsx.utils.book_new();
const sheet = xlsx.utils.json_to_sheet(rows);
sheet["!cols"] = [14, 10, 22, 36, 24, 38, 38, 64, 18, 14, 20, 18, 64, 16, 16, 58, 72].map((wch) => ({ wch }));
xlsx.utils.book_append_sheet(workbook, sheet, "FR-01");
xlsx.writeFile(workbook, path.join(hwRoot, "test-cases/HW06-test-cases.xlsx"));

const counts = results.reduce((acc, result) => { acc[result.outcome] = (acc[result.outcome] || 0) + 1; return acc; }, {});
process.stdout.write(`${JSON.stringify({ counts, bugCounts: results.filter((item) => item.bugId).reduce((acc, item) => { acc[item.bugId] = (acc[item.bugId] || 0) + 1; return acc; }, {}), workbookRows: rows.length }, null, 2)}\n`);
