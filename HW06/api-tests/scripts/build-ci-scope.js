// Derives ci/scope.json (the passing regression baseline) from the milestone case-result matrices.
// Baseline = cases whose outcome is PASS in the full local run, excluding FR-01 cases that need external adapters.
const fs = require("fs");
const path = require("path");
const hw = path.resolve(__dirname, "../..");
const external = new Set(["TC-FR01-038", "TC-FR01-039", "TC-FR01-040", "TC-FR01-041", "TC-FR01-051", "TC-FR01-053"]);
const files = { fr01: "newman/reports/fr01/fr01-case-results.json", fr09: "newman/reports/fr09/fr09-case-results.json", fr17: "newman/reports/fr17/fr17-case-results.json" };
const baseline = {};
for (const [key, file] of Object.entries(files)) {
  const rows = JSON.parse(fs.readFileSync(path.join(hw, file), "utf8"));
  baseline[key] = rows.filter((r) => r.outcome === "PASS" && !external.has(r.caseId)).map((r) => r.caseId);
}
const scope = { description: "Passing regression baseline of the HW06 requirement suite (scoped CI sample, not the full suite).", source: "newman/reports/{fr01,fr09,fr17}/*-case-results.json outcome = PASS, FR-01 external-adapter cases excluded", baseline };
fs.mkdirSync(path.join(hw, "ci"), { recursive: true });
fs.writeFileSync(path.join(hw, "ci/scope.json"), `${JSON.stringify(scope, null, 2)}\n`);
console.log(Object.fromEntries(Object.entries(baseline).map(([k, v]) => [k, v.length])));
