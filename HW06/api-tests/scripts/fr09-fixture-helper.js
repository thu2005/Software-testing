// FR-09 fixture helper — runs ONLY against the disposable SUT workspace (never the original backend).
// Disclosed isolated-database fixture for things the public API cannot do: deactivate a coupon,
// count coupon_usage rows, delete run-scoped usage rows, forge tokens and record per-case evidence.
// Usage: node fr09-fixture-helper.js <disposableBackendDir> <port> <recordsFile>
const http = require("http");
const fs = require("fs");
const path = require("path");

const backendDir = path.resolve(process.argv[2] || "");
const port = Number(process.argv[3] || 3100);
const recordsFile = path.resolve(process.argv[4] || "fr09-records.jsonl");
const runtimeMarker = `${path.sep}.runtime${path.sep}`;
if (!backendDir.includes(runtimeMarker) || !fs.existsSync(path.join(backendDir, "server.js"))) {
  console.error("Refusing to run: backend dir must be a disposable workspace under .runtime/");
  process.exit(2);
}

const sqlite3 = require(path.join(backendDir, "node_modules", "sqlite3"));
const jwt = require(path.join(backendDir, "node_modules", "jsonwebtoken"));
const serverSource = fs.readFileSync(path.join(backendDir, "server.js"), "utf8");
const secretMatch = serverSource.match(/SECRET_KEY\s*=\s*"([^"]+)"/);
if (!secretMatch) throw new Error("SUT signing secret not found in disposable server.js");
const SECRET = secretMatch[1]; // never logged or returned
const db = new sqlite3.Database(path.join(backendDir, "database.sqlite"));

const run = (sql, params = []) => new Promise((resolve, reject) => db.run(sql, params, function (err) { err ? reject(err) : resolve(this.changes); }));
const get = (sql, params = []) => new Promise((resolve, reject) => db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row))));

const b64url = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");

async function handle(route, body) {
  if (route === "/health") return { ok: true };
  if (route === "/deactivate") {
    const changes = await run("UPDATE coupons SET is_active = 0 WHERE code = ?", [body.code]);
    return { changes };
  }
  if (route === "/usage-count") {
    const row = await get("SELECT COUNT(*) AS n FROM coupon_usage WHERE coupon_id = ? AND user_id = ?", [body.coupon_id, body.user_id]);
    return { count: row.n };
  }
  if (route === "/tables") {
    const usage = await get("SELECT COUNT(*) AS n FROM coupon_usage");
    const coupons = await get("SELECT COUNT(*) AS n FROM coupons");
    const users = await get("SELECT COUNT(*) AS n FROM users");
    const schema = await get("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('coupons','coupon_usage','users')");
    return { coupon_usage: usage.n, coupons: coupons.n, users: users.n, tablesPresent: schema.n };
  }
  if (route === "/usage-rows") {
    const ids = (body.userIds || []).map(Number).filter(Number.isInteger);
    if (!ids.length) return { count: 0 };
    const row = await get(`SELECT COUNT(*) AS n FROM coupon_usage WHERE user_id IN (${ids.map(() => "?").join(",")})`, ids);
    return { count: row.n };
  }
  if (route === "/cleanup") {
    const userIds = (body.userIds || []).map(Number).filter(Number.isInteger);
    let removed = 0;
    for (const id of userIds) removed += await run("DELETE FROM coupon_usage WHERE user_id = ?", [id]);
    const couponIds = (body.couponIds || []).map(Number).filter(Number.isInteger);
    for (const id of couponIds) removed += await run("DELETE FROM coupon_usage WHERE coupon_id = ?", [id]);
    return { removedUsageRows: removed };
  }
  if (route === "/forge") {
    const payload = { id: body.id, role: body.role || "user" };
    if (body.kind === "expired") return { token: jwt.sign({ ...payload, iat: Math.floor(Date.now() / 1000) - 7200, exp: Math.floor(Date.now() / 1000) - 3600 }, SECRET) };
    if (body.kind === "bad-signature") {
      const valid = jwt.sign(payload, SECRET).split(".");
      const sig = valid[2];
      valid[2] = (sig[0] === "A" ? "B" : "A") + sig.slice(1);
      return { token: valid.join(".") };
    }
    if (body.kind === "alg-none") return { token: `${b64url({ alg: "none", typ: "JWT" })}.${b64url(payload)}.` };
    throw new Error(`unknown forge kind ${body.kind}`);
  }
  if (route === "/record") {
    fs.appendFileSync(recordsFile, `${JSON.stringify(body)}\n`, "utf8");
    return { ok: true };
  }
  throw Object.assign(new Error("not found"), { status: 404 });
}

http
  .createServer((req, res) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", async () => {
      try {
        const route = req.url.split("?")[0];
        const body = raw ? JSON.parse(raw) : {};
        if (route !== "/health" && req.headers["x-student-id"] !== "23120170") {
          res.writeHead(400, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: "X-Student-Id required" }));
        }
        const result = await handle(route, body);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(result));
      } catch (error) {
        res.writeHead(error.status || 500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: error.message }));
      }
    });
  })
  .listen(port, "127.0.0.1", () => console.log(`fr09 fixture helper listening on 127.0.0.1:${port}`));
