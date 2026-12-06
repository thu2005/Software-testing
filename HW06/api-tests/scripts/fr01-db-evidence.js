const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const mode = process.argv[2];
const dbPath = path.resolve(process.env.FR01_DB_PATH || "");
const disposableRoot = path.resolve(process.env.FR01_DISPOSABLE_ROOT || "");
const backendDir = path.resolve(process.env.FR01_BACKEND_DIR || path.dirname(dbPath));
const snapshotPath = path.resolve(process.env.FR01_DB_SNAPSHOT || "");
const targetEmail = process.env.FR01_TARGET_EMAIL || "";
const targetPassword = process.env.FR01_TARGET_PASSWORD || "";

if (!['snapshot', 'verify'].includes(mode)) throw new Error("Usage: node fr01-db-evidence.js snapshot|verify");
if (!process.env.FR01_DB_PATH || !process.env.FR01_DISPOSABLE_ROOT || !process.env.FR01_DB_SNAPSHOT) {
  throw new Error("Set FR01_DB_PATH, FR01_DISPOSABLE_ROOT and FR01_DB_SNAPSHOT");
}
const relativeDb = path.relative(disposableRoot, dbPath);
if (relativeDb.startsWith("..") || path.isAbsolute(relativeDb)) throw new Error("Database must be inside FR01_DISPOSABLE_ROOT");
if (!fs.existsSync(dbPath)) throw new Error("Disposable database does not exist");

const sqliteModule = process.env.FR01_SQLITE3_MODULE
  ? path.resolve(process.env.FR01_SQLITE3_MODULE)
  : path.join(backendDir, "node_modules", "sqlite3");
const sqlite3 = require(sqliteModule).verbose();
const db = new sqlite3.Database(dbPath);

function all(sql, params = []) {
  return new Promise((resolve, reject) => db.all(sql, params, (error, rows) => error ? reject(error) : resolve(rows)));
}

function fingerprint(value) {
  return crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

async function state() {
  const schema = await all("SELECT name, type, sql FROM sqlite_master WHERE type IN ('table','index') ORDER BY type, name");
  const users = await all("SELECT id, name, email, role, login_attempts, locked_until FROM users ORDER BY id");
  const unrelated = targetEmail ? users.filter((user) => user.email !== targetEmail) : users;
  return {
    schemaFingerprint: fingerprint(schema),
    unrelatedUsersFingerprint: fingerprint(unrelated),
    unrelatedUserCount: unrelated.length,
  };
}

async function main() {
  if (mode === "snapshot") {
    const baseline = await state();
    fs.mkdirSync(path.dirname(snapshotPath), { recursive: true });
    fs.writeFileSync(snapshotPath, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
    process.stdout.write(`${JSON.stringify({ mode, database: path.basename(dbPath), ...baseline }, null, 2)}\n`);
    return;
  }

  if (!fs.existsSync(snapshotPath)) throw new Error("Snapshot file does not exist");
  const baseline = JSON.parse(fs.readFileSync(snapshotPath, "utf8"));
  const current = await state();
  const result = {
    mode,
    database: path.basename(dbPath),
    schemaUnchanged: current.schemaFingerprint === baseline.schemaFingerprint,
    unrelatedUsersUnchanged: current.unrelatedUsersFingerprint === baseline.unrelatedUsersFingerprint,
    unrelatedUserCount: current.unrelatedUserCount,
  };

  if (targetEmail && targetPassword) {
    const rows = await all("SELECT password FROM users WHERE email = ?", [targetEmail]);
    result.targetUserCount = rows.length;
    result.passwordNotPlaintext = rows.length === 1 && rows[0].password !== targetPassword;
  }
  result.passed = result.schemaUnchanged && result.unrelatedUsersUnchanged
    && (result.passwordNotPlaintext === undefined || result.passwordNotPlaintext);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!result.passed) process.exitCode = 1;
}

main()
  .catch((error) => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; })
  .finally(() => db.close());

