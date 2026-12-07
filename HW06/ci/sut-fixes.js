// Bug fixes applied ONLY to the disposable copy of the SUT in the CI "fixed" scope.
// The SUT repository and the working copy are never modified. Rules come from README FR-01/FR-09/FR-17, SEC-01..03.
// Each fix has a switch; the enabled switches are listed in ci/sut-fixes.json.
const fs = require("fs");
const path = require("path");

const REGISTER = `app.post("/api/register", (req, res) => {
  const { name, email, password } = req.body || {};
  const bad = (status, error) => res.status(status).json({ error });
  if (on("BUG-FR01-005")) {
    if (typeof name !== "string" || name === "") return bad(400, "name is required");
    if (typeof email !== "string" || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.trim())) return bad(400, "invalid email");
    if (typeof password !== "string" || password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\\d/.test(password) || !/[@$!%*?&]/.test(password)) return bad(400, "weak password");
  }
  if (on("BUG-FR01-005:blank-name") && typeof name === "string" && name !== "" && name.trim() === "") return bad(400, "name is required");
  let stored = password;
  if (on("BUG-FR01-007")) {
    const salt = crypto.randomBytes(16).toString("hex");
    stored = "scrypt$" + salt + "$" + crypto.scryptSync(String(password), salt, 32).toString("hex");
  }
  const sql = on("BUG-FR01-006")
    ? "INSERT INTO users (name, email, password) SELECT ?1, ?2, ?3 WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = ?2)"
    : "INSERT INTO users (name, email, password) VALUES (?1, ?2, ?3)";
  db.run(sql, [name, email, stored], function (err) {
    if (err) return bad(500, err.message);
    if (!this.changes) return bad(409, "email already registered");
    res.json({ message: "User registered successfully", id: this.lastID });
  });
});

const passwordMatches = (stored, given) => {
  const [scheme, salt, hash] = String(stored).split("$");
  if (scheme !== "scrypt" || !hash) return stored === given;
  return crypto.scryptSync(String(given), salt, 32).toString("hex") === hash;
};

`;

const APPLY = `app.post(
  "/api/apply-coupon",
  (req, res, next) => (on("BUG-FR09-003") ? authenticateToken(req, res, next) : next()),
  (req, res) => {
    const { code, total_amount, user_id } = req.body || {};
    const bad = (status, error) => res.status(status).json({ error });
    if (typeof code !== "string" || !code) return bad(400, "code is required");
    if (typeof total_amount !== "number" || !Number.isFinite(total_amount)) return bad(400, "total_amount must be a number");
    db.get("SELECT * FROM coupons WHERE code = ? AND is_active = 1", [code], (err, coupon) => {
      if (err) return bad(500, err.message);
      if (!coupon) return bad(404, "coupon not found");
      const enough = on("BUG-FR09-002") ? total_amount >= coupon.min_order_amount : total_amount > coupon.min_order_amount;
      if (!enough) return bad(400, "order total below minimum");
      if (new Date(coupon.expired_at) < new Date()) return bad(400, "coupon expired");
      const userId = on("BUG-FR09-004") && req.user ? req.user.id : user_id;
      db.get("SELECT COUNT(*) AS used FROM coupon_usage WHERE coupon_id = ? AND user_id = ?", [coupon.id, userId], (err2, row) => {
        if (err2) return bad(500, err2.message);
        if (userId && row.used >= coupon.max_uses_per_user) return bad(400, "usage limit reached");
        let discount_amount = coupon.discount_value;
        if (coupon.type === "percent") {
          discount_amount = on("BUG-FR09-001") ? (total_amount * coupon.discount_value) / 100 : Math.floor(total_amount * (1 - coupon.discount_value));
        }
        res.json({ success: true, coupon_id: coupon.id, discount_amount, final_amount: total_amount - discount_amount, message: "applied" });
      });
    });
  },
);

`;

const ADMIN_GUARD = `app.post("/api/admin/coupons", authenticateToken, (req, res) => {
  const body = req.body || {};
  const bad = (status, error) => res.status(status).json({ error });
  if (on("BUG-FR17-003") && req.user.role !== "admin") return bad(403, "admin role required");
  const required = ["code", "type", "discount_value", "min_order_amount", "expired_at", "max_uses_per_user"];
  if (on("BUG-FR17-001") && required.some((k) => body[k] === undefined || body[k] === null || body[k] === "")) return bad(400, "missing required field");
  if (on("BUG-FR17-002")) {
    const num = (v, ok) => v === undefined || v === null || v === "" || (typeof v === "number" && Number.isFinite(v) && ok(v));
    const text = (v, ok) => v === undefined || v === null || v === "" || (typeof v === "string" && ok(v));
    const valid = text(body.code, () => true) && text(body.type, (v) => v === "percent" || v === "fixed") &&
      num(body.discount_value, (v) => v > 0) && num(body.min_order_amount, (v) => v >= 0) && num(body.max_uses_per_user, (v) => v >= 1) &&
      text(body.expired_at, (v) => !Number.isNaN(Date.parse(v)));
    if (!valid) return bad(400, "invalid field value");
  }
`;

function replaceBlock(source, start, end, replacement) {
  const a = source.indexOf(start);
  const b = source.indexOf(end);
  if (a < 0 || b <= a) throw new Error(`SUT layout changed: cannot locate block ${start}`);
  return source.slice(0, a) + replacement + source.slice(b);
}

function applyFixes(backendDir, enabled) {
  if (!backendDir.split(path.sep).includes(".runtime")) throw new Error("fixes may only be applied to a disposable copy under .runtime");
  const file = path.join(backendDir, "server.js");
  let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  s = replaceBlock(s, 'app.post("/api/register"', 'app.post("/api/login"', REGISTER);
  const compare = "if (user.password === password) {";
  if (!s.includes(compare)) throw new Error("SUT layout changed: login password comparison");
  s = s.replace(compare, "if (passwordMatches(user.password, password)) {");
  s = replaceBlock(s, 'app.post("/api/apply-coupon"', 'app.post("/api/coupon-usage"', APPLY);
  const head = /app\.post\("\/api\/admin\/coupons", authenticateToken, \(req, res\) => \{\n/;
  if (!head.test(s)) throw new Error("SUT layout changed: admin coupon route");
  s = s.replace(head, () => ADMIN_GUARD);
  const header = `const crypto = require("crypto");\nconst FIXES = ${JSON.stringify(enabled)};\nconst on = (id) => FIXES.includes(id);\n`;
  fs.writeFileSync(file, header + s, "utf8");
}

module.exports = { applyFixes };
