#!/usr/bin/env node
// HW06 suite orchestrator (local + CI). Starts a DISPOSABLE copy of the SUT with a brand-new database,
// starts the fixture helper, runs the FR-01 / FR-09 / FR-17 Newman collections, stops everything and writes
// console + HTML + sanitized evidence and a per-case result matrix.
//
//   node run-suite.js --sut <SUT repo root> --scope full|fixed|baseline --out <dir> [--tag name] [--newman <dir>]
//
// scope=full      every reviewed case (FR-01 external adapters are executed first), compared with M2-M4 results
// scope=fixed     every reviewed case against the disposable SUT copy with the bug fixes enabled in ci/sut-fixes.json;
//                 the three UI-rendering gates are not automated (those cases stay INCOMPLETE). Any FAIL => exit 1.
// scope=baseline  the case ids listed in ci/scope.json (cases that passed in the full run)
// Never touches the original SUT working copy: it is only read (copied without database.sqlite).
const fs = require("fs");
const path = require("path");
const http = require("http");
const crypto = require("crypto");
const { spawn, spawnSync } = require("child_process");

const hw = path.resolve(__dirname, "../..");
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > -1 ? process.argv[i + 1] : def; };
const scope = arg("scope", "baseline");
const tag = arg("tag", `${scope}-${Date.now()}`);
const sutRoot = path.resolve(arg("sut", path.join(hw, "../../CSC13003-eshop")));
const outDir = path.resolve(arg("out", path.join(hw, "newman/reports/full-suite")));
const newmanDir = path.resolve(arg("newman", path.join(hw, ".runtime/newman")));
if (!["full", "fixed", "baseline"].includes(scope)) throw new Error("--scope must be full, fixed or baseline");
const UI_ONLY = ["TC-FR01-041", "TC-FR09-047", "TC-FR17-052"];

const ws = path.join(hw, ".runtime", `sut-${tag}`);
const privateDir = path.join(ws, "private");
const backend = path.join(ws, "backend");
if (!ws.includes(`${path.sep}.runtime${path.sep}`)) throw new Error("workspace must be under .runtime");
const mask = (v) => { if (process.env.GITHUB_ACTIONS) console.log(`::add-mask::${v}`); };

const COLLECTIONS = [
  { key: "fr01", title: "FR-01 POST /api/register", collection: "HW06-FR01.postman_collection.json", data: "fr01-cases.json", results: "newman/reports/fr01/fr01-case-results.json" },
  { key: "fr09", title: "FR-09 POST /api/apply-coupon", collection: "HW06-FR09.postman_collection.json", data: "fr09-reviewed-cases.json", results: "newman/reports/fr09/fr09-case-results.json" },
  { key: "fr17", title: "FR-17 POST /api/admin/coupons", collection: "HW06-FR17.postman_collection.json", data: "fr17-reviewed-cases.json", results: "newman/reports/fr17/fr17-case-results.json" },
];
const FR01_EXTERNAL = ["TC-FR01-038", "TC-FR01-039", "TC-FR01-040", "TC-FR01-051", "TC-FR01-053"];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").toUpperCase();
const get = (url) => new Promise((resolve) => http.get(url, { headers: { "X-Student-Id": "23120170" } }, (res) => { res.resume(); resolve(res.statusCode); }).on("error", () => resolve(0)));
async function waitFor(url, label) {
  for (let i = 0; i < 60; i++) { if ((await get(url)) > 0) return; await sleep(500); }
  throw new Error(`${label} did not become ready: ${url}`);
}

function prepareWorkspace() {
  fs.rmSync(ws, { recursive: true, force: true });
  fs.mkdirSync(privateDir, { recursive: true });
  fs.cpSync(path.join(sutRoot, "backend"), backend, { recursive: true, filter: (src) => !/database\.sqlite(-journal|-wal|-shm)?$/.test(src) });
  if (fs.existsSync(path.join(backend, "database.sqlite"))) throw new Error("database.sqlite must not be copied: the job must create a fresh database");
}

function seedCredentials() {
  const src = fs.readFileSync(path.join(backend, "database.js"), "utf8");
  const admin = src.match(/run\('Admin User', '([^']+)', '([^']+)', 'admin'\)/);
  const user = src.match(/run\('Test User', '([^']+)', '([^']+)', 'user'\)/);
  if (!admin || !user) throw new Error("seed users not found in the SUT database.js");
  const registration = `Aa1!${crypto.randomBytes(6).toString("hex")}`;
  [admin[2], user[2], registration].forEach(mask);
  return { adminEmail: admin[1], adminPassword: admin[2], userEmail: user[1], userPassword: user[2], registrationPassword: registration };
}

function writeEnv(creds) {
  const values = [["baseUrl", "http://127.0.0.1:3000"], ...Object.entries(creds)].map(([key, value]) => ({ key, value, enabled: true }));
  const file = path.join(privateDir, "env.json");
  fs.writeFileSync(file, JSON.stringify({ id: "hw06-suite-env", name: `HW06 ${tag}`, values, _postman_variable_scope: "environment" }), "utf8");
  return file;
}

const procs = [];
function startProcess(name, args, cwd) {
  const out = fs.openSync(path.join(privateDir, `${name}.out.log`), "a");
  const err = fs.openSync(path.join(privateDir, `${name}.err.log`), "a");
  const child = spawn(process.execPath, args, { cwd, stdio: ["ignore", out, err] });
  procs.push(child);
  return child;
}
async function stopAll() {
  for (const p of procs) { try { p.kill(); } catch (_) { /* already stopped */ } }
  await sleep(1000);
}

function selectCases(def) {
  const all = JSON.parse(fs.readFileSync(path.join(hw, "api-tests/data", def.data), "utf8"));
  if (scope === "full") return all;
  if (scope === "fixed") {
    // Drop only the "UI evidence pending" gate; every API request and assertion of these cases still runs.
    return all.map((c) => {
      if (!UI_ONLY.includes(c._id)) return c;
      if (def.key === "fr01") return { ...c, harness: { ...c.harness, externalChecks: [] } };
      return { ...c, exec: { ...c.exec, uiPending: false } };
    });
  }
  const wanted = JSON.parse(fs.readFileSync(path.join(hw, "ci/scope.json"), "utf8")).baseline[def.key] || [];
  const byId = new Map(all.map((c) => [c._id, c]));
  return wanted.map((id) => { if (!byId.has(id)) throw new Error(`scope.json lists unknown case ${id}`); return byId.get(id); });
}

function runExternalFr01(creds, evidenceDir) {
  fs.mkdirSync(evidenceDir, { recursive: true });
  const env = { ...process.env, FR01_BASE_URL: "http://127.0.0.1:3000", FR01_ADMIN_EMAIL: creds.adminEmail, FR01_ADMIN_PASSWORD: creds.adminPassword, FR01_RUN_ID: String(Date.now()),
    FR01_EVIDENCE_PATH: path.join(evidenceDir, "tc-fr01-051.json"), FR01_EVIDENCE_DIR: evidenceDir, FR01_DB_PATH: path.join(backend, "database.sqlite"), FR01_DISPOSABLE_ROOT: ws, FR01_BACKEND_DIR: backend };
  for (const script of ["run-fr01-concurrency.js", "run-fr01-db-evidence.js"]) {
    const r = spawnSync(process.execPath, [path.join(__dirname, script)], { env, encoding: "utf8" });
    fs.writeFileSync(path.join(privateDir, `${script}.log`), `${r.stdout}\n${r.stderr}`);
    console.log(`[external] ${script} exit ${r.status}`);
  }
  for (const f of fs.readdirSync(evidenceDir)) if (/private\.json$/.test(f)) fs.rmSync(path.join(evidenceDir, f)); // baselines hold fingerprints; keep out of artifacts
}

function externalPassed(id, dir) {
  const file = path.join(dir, `${id.toLowerCase()}.json`);
  if (!fs.existsSync(file)) return { ready: false, passed: null };
  const e = JSON.parse(fs.readFileSync(file, "utf8"));
  return { ready: true, passed: id === "TC-FR01-051" ? e.passed : e.verification?.passed };
}

function runNewman(def, cases, envFile, dir, externalDir) {
  const dataFile = path.join(privateDir, `${def.key}-data.json`);
  const rawFile = path.join(privateDir, `${def.key}.raw.json`);
  const rows = cases.map((c) => (def.key === "fr01" && FR01_EXTERNAL.includes(c._id) ? { ...c, externalEvidenceReady: !!externalPassed(c._id, externalDir).ready } : c));
  fs.writeFileSync(dataFile, JSON.stringify(rows), "utf8");
  fs.mkdirSync(dir, { recursive: true });
  const bin = path.join(newmanDir, "node_modules/newman/bin/newman.js");
  const args = [bin, "run", path.join(hw, "api-tests/collections", def.collection), "-e", envFile, "-d", dataFile, "--color", "off", "--disable-unicode", "-r", "cli,json,htmlextra",
    "--reporter-json-export", rawFile, "--reporter-htmlextra-export", path.join(dir, `${def.key}-newman-report.html`), "--reporter-htmlextra-skipSensitiveData", "--reporter-htmlextra-title", `HW06 ${def.title} (${scope})`];
  const r = spawnSync(process.execPath, args, { encoding: "utf8", maxBuffer: 1 << 28 });
  const consoleText = `${r.stdout}${r.stderr}`;
  fs.writeFileSync(path.join(dir, `${def.key}-newman-console.txt`), consoleText, "utf8");
  console.log(`[newman] ${def.key}: ${rows.length} cases, exit ${r.status}`);
  if (!fs.existsSync(rawFile)) throw new Error(`Newman produced no result for ${def.key}\n${consoleText.slice(-2000)}`);
  return { rows, raw: JSON.parse(fs.readFileSync(rawFile, "utf8")), exit: r.status };
}

function evaluate(def, rows, raw, externalDir) {
  return rows.map((c, index) => {
    const failures = raw.run.failures.filter((f) => f.cursor.iteration === index).map((f) => ({ test: f.error.test, message: f.error.message }));
    let outcome;
    if (def.key === "fr01") {
      const ext = FR01_EXTERNAL.includes(c._id) ? externalPassed(c._id, externalDir) : { passed: null };
      const pendingUi = c._id === "TC-FR01-041";
      const failed = (failures.length > 0 && !(pendingUi && scope !== "fixed")) || ext.passed === false;
      outcome = pendingUi && !(scope === "fixed" && failed) ? "INCOMPLETE" : failed ? "FAIL" : "PASS";
    } else {
      const real = failures.filter((f) => !f.test.includes("pending human UI verification"));
      outcome = real.length ? "FAIL" : c.exec?.uiPending || UI_ONLY.includes(c._id) ? "INCOMPLETE" : c.oracle !== "NORMATIVE" ? "CAPTURED" : "PASS";
    }
    return { caseId: c._id, source: c.source, oracle: c.oracle, outcome, failures };
  });
}

function sanitize(def, rows, raw) {
  return {
    collection: def.collection, scope, cases: rows.length, studentId: "23120170", timings: raw.run.timings, stats: raw.run.stats,
    executions: raw.run.executions.map((e) => ({ iteration: e.cursor.iteration + 1, request: e.item?.name || "", method: e.request?.method || "", url: e.request?.url?.path ? `/${e.request.url.path.join("/")}` : "", status: e.response?.code ?? null,
      studentHeaderPresent: !!e.request?.header?.some?.((h) => h.key.toLowerCase() === "x-student-id" && h.value === "23120170") })),
    failures: raw.run.failures.map((f) => ({ iteration: f.cursor.iteration + 1, caseId: rows[f.cursor.iteration]._id, test: f.error.test, message: f.error.message })),
  };
}

(async () => {
  console.log(`HW06 suite: scope=${scope} tag=${tag} sut=${sutRoot}`);
  prepareWorkspace();
  const creds = seedCredentials();
  let fixes = null;
  if (scope === "fixed") {
    fixes = JSON.parse(fs.readFileSync(path.join(hw, "ci/sut-fixes.json"), "utf8")).enabled;
    require(path.join(hw, "ci/sut-fixes.js")).applyFixes(backend, fixes);
  }
  const envFile = writeEnv(creds);
  let exitCode = 0;
  const summary = { scope, tag, started: new Date().toISOString(), sutRevision: null, database: "created fresh by the SUT at server start (not copied)", collections: {} };
  if (fixes) Object.assign(summary, { sutFixesApplied: fixes, uiChecksNotAutomated: UI_ONLY, failedCases: [] });
  try {
    const rev = spawnSync("git", ["-C", sutRoot, "rev-parse", "HEAD"], { encoding: "utf8" });
    summary.sutRevision = rev.status === 0 ? rev.stdout.trim() : "unknown";
    startProcess("server", ["server.js"], backend);
    await waitFor("http://127.0.0.1:3000/api/products", "SUT");
    startProcess("helper", [path.join(__dirname, "fr09-fixture-helper.js"), backend, "3100", path.join(privateDir, "records.jsonl")], hw);
    await waitFor("http://127.0.0.1:3100/health", "fixture helper");
    const externalDir = path.join(outDir, "fr01", "external");
    if (scope !== "baseline") runExternalFr01(creds, externalDir);
    for (const def of COLLECTIONS) {
      const cases = selectCases(def);
      if (!cases.length) continue;
      const { rows, raw, exit } = runNewman(def, cases, envFile, path.join(outDir, def.key), externalDir);
      const results = evaluate(def, rows, raw, externalDir);
      fs.writeFileSync(path.join(outDir, def.key, `${def.key}-newman-sanitized.json`), `${JSON.stringify(sanitize(def, rows, raw), null, 2)}\n`);
      fs.writeFileSync(path.join(outDir, def.key, `${def.key}-case-results.json`), `${JSON.stringify(results, null, 2)}\n`);
      const counts = results.reduce((a, r) => { a[r.outcome] = (a[r.outcome] || 0) + 1; return a; }, {});
      const s = raw.run.stats;
      const entry = { cases: rows.length, requests: s.requests.total, assertions: s.assertions.total, assertionFailures: s.assertions.failed, outcomes: counts, newmanExit: exit };
      if (scope === "full") {
        const ref = JSON.parse(fs.readFileSync(path.join(hw, def.results), "utf8"));
        const refMap = new Map(ref.map((r) => [r.caseId, r.outcome]));
        entry.reconciliation = { milestoneCases: ref.length, differences: results.filter((r) => refMap.get(r.caseId) !== r.outcome).map((r) => ({ caseId: r.caseId, fullSuite: r.outcome, milestone: refMap.get(r.caseId) })) };
      }
      summary.collections[def.key] = entry;
      if (exit !== 0) exitCode = 1;
      if (scope === "fixed") {
        const failed = results.filter((r) => r.outcome === "FAIL").map((r) => r.caseId);
        summary.failedCases.push(...failed);
        if (failed.length) exitCode = 1;
      }
    }
  } finally {
    await stopAll();
  }
  const tables = path.join(backend, "database.sqlite");
  summary.databaseSha256AfterStop = fs.existsSync(tables) ? sha(tables) : null;
  summary.finished = new Date().toISOString();
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "suite-summary.json"), `${JSON.stringify(summary, null, 2)}\n`);
  console.log(JSON.stringify(summary, null, 2));
  process.exit(exitCode);
})().catch(async (e) => { console.error(e); await stopAll(); process.exit(2); });
