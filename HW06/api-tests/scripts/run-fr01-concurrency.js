const fs = require("fs");
const path = require("path");

const studentId = "23120170";
const baseUrl = String(process.env.FR01_BASE_URL || "").replace(/\/$/, "");
const adminEmail = process.env.FR01_ADMIN_EMAIL || "";
const adminPassword = process.env.FR01_ADMIN_PASSWORD || "";
const runId = process.env.FR01_RUN_ID || String(Date.now());
const evidencePath = process.env.FR01_EVIDENCE_PATH || "";

if (!baseUrl || !adminEmail || !adminPassword) {
  throw new Error("Set FR01_BASE_URL, FR01_ADMIN_EMAIL and FR01_ADMIN_PASSWORD. Credentials are never written to evidence.");
}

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

function writeEvidence(evidence) {
  const serialized = `${JSON.stringify(evidence, null, 2)}\n`;
  if (evidencePath) {
    const resolved = path.resolve(evidencePath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    fs.writeFileSync(resolved, serialized, "utf8");
  }
  process.stdout.write(serialized);
}

async function main() {
  const email = `fr01.tc-fr01-051.${runId}@example.test`;
  const body = { name: "FR01 Concurrent User", email, password: "ValidPass1!" };
  const evidence = {
    caseId: "TC-FR01-051",
    studentId,
    runId,
    email,
    requestStatuses: [],
    successSchemaValid: false,
    matchingUsersAfterRace: null,
    cleanupStatuses: [],
    matchingUsersAfterCleanup: null,
    passed: false,
  };

  let token = "";
  let matchingIds = [];
  try {
    const login = await request("POST", "/api/login", { body: { email: adminEmail, password: adminPassword } });
    if (login.status !== 200 || typeof login.json?.token !== "string") throw new Error("Admin support login failed");
    token = login.json.token;

    const responses = await Promise.all([
      request("POST", "/api/register", { body }),
      request("POST", "/api/register", { body }),
    ]);
    evidence.requestStatuses = responses.map((response) => response.status);
    const successes = responses.filter((response) => response.status === 200);
    evidence.successSchemaValid = successes.length === 1
      && successes[0].json?.message === "User registered successfully"
      && typeof successes[0].json?.id === "number";

    const list = await request("GET", "/api/admin/users", { token });
    if (list.status !== 200 || !Array.isArray(list.json)) throw new Error("Admin verification list failed");
    const matches = list.json.filter((user) => user.email === email);
    matchingIds = matches.map((user) => user.id);
    evidence.matchingUsersAfterRace = matchingIds.length;
    evidence.passed = evidence.requestStatuses.filter((status) => status === 200).length === 1
      && evidence.requestStatuses.filter((status) => status !== 200).length === 1
      && evidence.successSchemaValid
      && matchingIds.length === 1;
  } catch (error) {
    evidence.error = error.message;
  } finally {
    if (token) {
      const cleanupList = await request("GET", "/api/admin/users", { token });
      if (cleanupList.status === 200 && Array.isArray(cleanupList.json)) {
        matchingIds = cleanupList.json.filter((user) => user.email === email).map((user) => user.id);
      }
      for (const id of matchingIds) {
        const cleanup = await request("DELETE", `/api/admin/users/${id}`, { token });
        evidence.cleanupStatuses.push(cleanup.status);
      }
      const finalList = await request("GET", "/api/admin/users", { token });
      if (finalList.status === 200 && Array.isArray(finalList.json)) {
        evidence.matchingUsersAfterCleanup = finalList.json.filter((user) => user.email === email).length;
      }
    }
  }

  writeEvidence(evidence);
  if (!evidence.passed || evidence.matchingUsersAfterCleanup !== 0) process.exitCode = 1;
}

main().catch((error) => {
  writeEvidence({ caseId: "TC-FR01-051", studentId, runId, passed: false, error: error.message });
  process.exitCode = 1;
});

