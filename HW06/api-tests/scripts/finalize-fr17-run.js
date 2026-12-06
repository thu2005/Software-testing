// Turns the real FR-17 Newman raw JSON (kept private under .runtime) into sanitized evidence, a case-result
// matrix and the FR-17 Excel sheet. Outcomes are derived only from executed assertions.
const fs = require("fs");
const path = require("path");

const hwRoot = path.resolve(__dirname, "../..");
const dataPath = path.join(hwRoot, "api-tests/data/fr17-reviewed-cases.json");
const rawPath = path.join(hwRoot, ".runtime/private-evidence/m4-fr17.raw.json");
const recordsPath = path.join(hwRoot, ".runtime/private-evidence/fr17-records.jsonl");
const reportDir = path.join(hwRoot, "newman/reports/fr17");
const xlsx = require(path.join(hwRoot, ".runtime/newman/node_modules/xlsx"));

const cases = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const raw = JSON.parse(fs.readFileSync(rawPath, "utf8"));
const records = new Map(fs.readFileSync(recordsPath, "utf8").trim().split("\n").map((l) => JSON.parse(l)).map((r) => [r.caseId, r]));

// Defect grouping is derived from the failing assertion names + case ids after triage (see bug-reports/).
const bugMap = {
  "BUG-FR17-001": ["003", "004", "005", "012", "013", "017", "021", "027", "030", "032", "036", "039", "040"],
  "BUG-FR17-002": ["006", "014", "015", "018", "019", "022", "029", "031", "033", "034", "037", "051", "059"],
  "BUG-FR17-003": ["049", "064"],
};
const bugOf = (id) => Object.entries(bugMap).filter(([, ids]) => ids.includes(id.slice(-3))).map(([bug]) => bug).join(", ");
const issueUrls = JSON.parse(fs.existsSync(path.join(__dirname, "fr17-issue-urls.json")) ? fs.readFileSync(path.join(__dirname, "fr17-issue-urls.json"), "utf8") : "{}");

const results = cases.map((testCase, index) => {
  const executions = raw.run.executions.filter((e) => e.cursor.iteration === index);
  const target = executions.find((e) => e.item?.name?.startsWith("02 Target"));
  const failures = raw.run.failures
    .filter((f) => f.cursor.iteration === index)
    .map((f) => ({ test: f.error.test, message: f.error.message, request: f.source?.name || "" }));
  const uiPending = testCase.exec.uiPending;
  const realFailures = failures.filter((f) => !f.test.includes("pending human UI verification"));
  let outcome;
  if (realFailures.length) outcome = "FAIL";
  else if (uiPending) outcome = "INCOMPLETE";
  else if (testCase.oracle !== "NORMATIVE") outcome = "CAPTURED";
  else outcome = "PASS";
  const rec = records.get(testCase._id);
  const bugs = realFailures.length ? bugOf(testCase._id) : "";
  return {
    caseId: testCase._id, source: testCase.source, category: testCase.category, risk: testCase.risk, requirement: testCase.requirement,
    audit: testCase.audit, oracle: testCase.oracle, outcome, targetStatus: target?.response?.code ?? null,
    stepStatuses: rec ? rec.steps.map((s) => s.status) : [],
    capture: testCase.oracle !== "NORMATIVE" && rec ? rec.steps : undefined,
    newmanFailures: failures, bugId: bugs,
    issueUrl: bugs ? bugs.split(", ").map((b) => issueUrls[b] || "PENDING HUMAN").join(", ") : "",
    evidence: ["newman/reports/fr17/fr17-newman-console.txt", "newman/reports/fr17/fr17-newman-report.html"],
  };
});

const stats = raw.run.stats;
const sanitized = {
  run: "M4-FR17-20261207", studentId: "23120170",
  collection: "api-tests/collections/HW06-FR17.postman_collection.json",
  data: "api-tests/data/fr17-reviewed-cases.json (65 reviewed cases)",
  timings: raw.run.timings,
  stats: { iterations: stats.iterations, requests: stats.requests, assertions: stats.assertions, prerequestScripts: stats.prerequestScripts, testScripts: stats.testScripts },
  note: "Newman request totals include pm.sendRequest calls made by fixture/step/verification/cleanup scripts; every execution carries X-Student-Id.",
  executions: raw.run.executions.map((e) => ({
    iteration: e.cursor.iteration + 1, request: e.item?.name || "", method: e.request?.method || "",
    url: e.request?.url?.path ? `/${e.request.url.path.join("/")}` : "", status: e.response?.code ?? null,
    studentHeaderPresent: e.request?.header?.some?.((h) => h.key.toLowerCase() === "x-student-id" && h.value === "23120170") || false,
    assertions: (e.assertions || []).map((a) => ({ assertion: a.assertion, passed: !a.error })),
  })),
  failures: raw.run.failures.map((f) => ({ iteration: f.cursor.iteration + 1, caseId: cases[f.cursor.iteration]._id, request: f.source?.name || "", test: f.error.test, message: f.error.message })),
};
fs.writeFileSync(path.join(reportDir, "fr17-newman-sanitized.json"), `${JSON.stringify(sanitized, null, 2)}\n`, "utf8");
fs.writeFileSync(path.join(reportDir, "fr17-case-results.json"), `${JSON.stringify(results, null, 2)}\n`, "utf8");

const rows = results.map((r) => {
  const c = cases.find((x) => x._id === r.caseId);
  return {
    "Case ID": r.caseId, Source: r.source, Category: r.category, Risk: r.risk, Requirement: r.requirement,
    "Input summary": c.inputSummary, Precondition: c.precondition, "Expected result": c.expected, "Human audit": r.audit, Oracle: r.oracle,
    "Execution outcome": r.outcome, "Target HTTP status": r.targetStatus ?? "N/A", "Step statuses": r.stepStatuses.join(", "),
    "Failure detail": r.newmanFailures.map((f) => `${f.test}: ${f.message}`).join(" | "),
    "Bug ID": r.bugId, "GitHub Issue": r.issueUrl, Evidence: r.evidence.join("; "),
  };
});
const workbookPath = path.join(hwRoot, "test-cases/HW06-test-cases.xlsx");
const workbook = fs.existsSync(workbookPath) ? xlsx.readFile(workbookPath) : xlsx.utils.book_new();
const sheet = xlsx.utils.json_to_sheet(rows);
sheet["!cols"] = [14, 10, 24, 38, 24, 38, 40, 64, 18, 14, 16, 16, 18, 70, 24, 40, 58].map((wch) => ({ wch }));
if (workbook.SheetNames.includes("FR-17")) { delete workbook.Sheets["FR-17"]; workbook.SheetNames = workbook.SheetNames.filter((n) => n !== "FR-17"); }
xlsx.utils.book_append_sheet(workbook, sheet, "FR-17");
xlsx.writeFile(workbook, workbookPath);

const counts = results.reduce((a, r) => { a[r.outcome] = (a[r.outcome] || 0) + 1; return a; }, {});
const bugCases = Object.fromEntries(Object.entries(bugMap).map(([b]) => [b, results.filter((r) => r.bugId.split(", ").includes(b)).length]));
console.log(JSON.stringify({ counts, bugCases, stats: sanitized.stats, failures: sanitized.failures.length, sheets: workbook.SheetNames, rows: rows.length }, null, 2));
