const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const studentId = "23120170";
const baseUrl = String(process.env.FR01_BASE_URL || "").replace(/\/$/, "");
const adminEmail = process.env.FR01_ADMIN_EMAIL || "";
const adminPassword = process.env.FR01_ADMIN_PASSWORD || "";
const runId = process.env.FR01_RUN_ID || String(Date.now());
const evidenceDir = path.resolve(process.env.FR01_EVIDENCE_DIR || "");
const dbPath = path.resolve(process.env.FR01_DB_PATH || "");
const disposableRoot = path.resolve(process.env.FR01_DISPOSABLE_ROOT || "");
const backendDir = path.resolve(process.env.FR01_BACKEND_DIR || path.dirname(dbPath));
const checker = path.resolve(__dirname, "fr01-db-evidence.js");

if (!baseUrl || !adminEmail || !adminPassword || !process.env.FR01_EVIDENCE_DIR
    || !process.env.FR01_DB_PATH || !process.env.FR01_DISPOSABLE_ROOT) {
  throw new Error("Set FR01_BASE_URL, FR01_ADMIN_EMAIL, FR01_ADMIN_PASSWORD, FR01_EVIDENCE_DIR, FR01_DB_PATH and FR01_DISPOSABLE_ROOT");
}

const cases = [
  { id: "TC-FR01-038", name: "FR01 Test User", email: `fr01.tc-fr01-038.${runId}@example.test`, password: "ValidPass1!", checkPassword: true },
  { id: "TC-FR01-039", name: "FR01 Test User", email: "x' OR 1=1 --@example.test", password: "ValidPass1!" },
  { id: "TC-FR01-040", name: "'; DROP TABLE users; --", email: `fr01.tc-fr01-040.${runId}@example.test`, password: "ValidPass1!" },
  { id: "TC-FR01-053", name: "FR01 Password SQL User", email: `fr01.tc-fr01-053.${runId}@example.test`, password: "Aa1!';--x", verifyLogin: true },
];

async function request(method, route, { token, body } = {}) {
  const headers = { "X-Student-Id": studentId };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = null;
  try { json = await response.json(); } catch (_) {}
  return { status: response.status, json };
}

function check(mode, testCase, snapshotPath) {
  const env = {
    ...process.env,
    FR01_DB_PATH: dbPath,
    FR01_DISPOSABLE_ROOT: disposableRoot,
    FR01_BACKEND_DIR: backendDir,
    FR01_DB_SNAPSHOT: snapshotPath,
    FR01_TARGET_EMAIL: testCase.email,
    FR01_TARGET_PASSWORD: testCase.checkPassword ? testCase.password : "",
  };
  const result = spawnSync(process.execPath, [checker, mode], { env, encoding: "utf8" });
  let output = null;
  try { output = JSON.parse(result.stdout); } catch (_) { output = { parseError: true }; }
  return { exitCode: result.status, output, stderr: result.stderr.trim() || undefined };
}

async function cleanup(token, email, preferredId) {
  const ids = new Set();
  if (Number.isInteger(preferredId)) ids.add(preferredId);
  const list = await request("GET", "/api/admin/users", { token });
  if (list.status === 200 && Array.isArray(list.json)) {
    list.json.filter((user) => user.email === email).forEach((user) => ids.add(user.id));
  }
  const statuses = [];
  for (const id of ids) statuses.push((await request("DELETE", `/api/admin/users/${id}`, { token })).status);
  const finalList = await request("GET", "/api/admin/users", { token });
  const remaining = finalList.status === 200 && Array.isArray(finalList.json)
    ? finalList.json.filter((user) => user.email === email).length
    : null;
  return { statuses, remaining };
}

async function main() {
  fs.mkdirSync(evidenceDir, { recursive: true });
  const login = await request("POST", "/api/login", { body: { email: adminEmail, password: adminPassword } });
  if (login.status !== 200 || typeof login.json?.token !== "string") throw new Error("Admin support login failed");
  const token = login.json.token;
  const summary = [];

  for (const testCase of cases) {
    const snapshotPath = path.join(evidenceDir, `${testCase.id.toLowerCase()}-baseline.private.json`);
    const before = check("snapshot", testCase, snapshotPath);
    const register = await request("POST", "/api/register", { body: { name: testCase.name, email: testCase.email, password: testCase.password } });
    const loginCheck = testCase.verifyLogin
      ? await request("POST", "/api/login", { body: { email: testCase.email, password: testCase.password } })
      : null;
    const verification = check("verify", testCase, snapshotPath);
    const cleaned = await cleanup(token, testCase.email, register.json?.id);
    const evidence = {
      caseId: testCase.id,
      studentId,
      runId,
      registerStatus: register.status,
      loginStatus: loginCheck?.status,
      baselineCaptured: before.exitCode === 0,
      verification: verification.output,
      checkerExitCode: verification.exitCode,
      cleanupStatuses: cleaned.statuses,
      matchingUsersAfterCleanup: cleaned.remaining,
      evidenceComplete: before.exitCode === 0 && verification.output?.mode === "verify" && cleaned.remaining === 0,
    };
    fs.writeFileSync(path.join(evidenceDir, `${testCase.id.toLowerCase()}.json`), `${JSON.stringify(evidence, null, 2)}\n`, "utf8");
    fs.rmSync(snapshotPath, { force: true });
    summary.push(evidence);
  }

  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
  if (summary.some((item) => !item.evidenceComplete)) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
