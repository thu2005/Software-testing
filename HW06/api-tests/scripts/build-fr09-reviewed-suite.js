// Builds the FR-09 reviewed suite (51 audited AI cases + 7 student cases) and the Postman collection.
// Inputs: data/fr09-cases.json (AI generation), test-cases/fr09/audit.md, test-cases/fr09/student-added.md.
// Outputs: data/fr09-reviewed-cases.json, collections/HW06-FR09.postman_collection.json, test-cases/fr09/reviewed-suite.md
const fs = require("fs");
const path = require("path");

const hwRoot = path.resolve(__dirname, "../..");
const caseDir = path.join(hwRoot, "test-cases", "fr09");
const aiPath = path.join(hwRoot, "api-tests", "data", "fr09-cases.json");
const reviewedPath = path.join(hwRoot, "api-tests", "data", "fr09-reviewed-cases.json");
const collectionPath = path.join(hwRoot, "api-tests", "collections", "HW06-FR09.postman_collection.json");
const engineSource = fs.readFileSync(path.join(__dirname, "fr09-engine.js"), "utf8");

const read = (file) => fs.readFileSync(file, "utf8");
const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content.endsWith("\n") ? content : `${content}\n`, "utf8");
};
const tableRows = (markdown, idPattern) =>
  markdown.split(/\r?\n/).filter((line) => idPattern.test(line)).map((line) => line.slice(1, -1).split("|").map((cell) => cell.trim().replaceAll("\\|", "|")));

// ---------- audit ----------
function parseAudit() {
  const rows = tableRows(read(path.join(caseDir, "audit.md")), /^\| TC-FR09-\d{3} \|/);
  const map = new Map(rows.map(([id, verdict, reasoning, studentFix]) => [id, { verdict, reasoning, studentFix }]));
  if (map.size !== 51) throw new Error(`Expected 51 audit rows, found ${map.size}`);
  const counts = { VALID: 0, INVALID: 0, INCOMPLETE: 0 };
  for (const [id, r] of map) {
    if (!(r.verdict in counts)) throw new Error(`${id}: bad verdict ${r.verdict}`);
    counts[r.verdict] += 1;
  }
  if (counts.VALID !== 34 || counts.INVALID !== 2 || counts.INCOMPLETE !== 15) throw new Error(`Audit summary changed ${JSON.stringify(counts)}`);
  return { map, counts };
}

// ---------- executable configuration per case (derived from audit corrections) ----------
const U = (code, times, who = "test") => ({ who, code, times });
const apply = (body, extra = {}) => ({ body, ...extra });
const B = (code, total, userId = "{{testUserId}}") => ({ code, total_amount: total, user_id: userId });

const overrides = {
  "TC-FR09-001": { steps: [apply(B("SAVE10", 500000), { expect: "success" })] },
  "TC-FR09-002": { steps: [apply(B("BIGBUY", 600000), { expect: "success" })] },
  "TC-FR09-006": { steps: [apply({ code: 123456, total_amount: 500000, user_id: "{{testUserId}}" }, { expect: "reject" })] },
  "TC-FR09-007": { steps: [apply(B("NOPE-{{runId}}", 500000), { expect: "reject" })] },
  "TC-FR09-008": { coupons: [{ key: "inactive", type: "percent", value: 10, min: 100000, expiry: "future", inactive: true }], steps: [apply(B("{{fx:inactive}}", 500000), { expect: "reject" })] },
  "TC-FR09-009": { steps: [apply(B("EXPIRED", 200000), { expect: "reject" })] },
  "TC-FR09-013": { steps: [apply(B("SAVE10", 300000), { expect: "success" })] },
  "TC-FR09-025": { coupons: [{ key: "equal", type: "fixed", value: 100000, min: 100000, expiry: "future" }], steps: [apply(B("{{fx:equal}}", 100000), { expect: "success" })] },
  "TC-FR09-026": { coupons: [{ key: "over", type: "fixed", value: 150000, min: 100000, expiry: "future" }], steps: [apply(B("{{fx:over}}", 100000), { expect: "capture" })] },
  "TC-FR09-027": { coupons: [{ key: "pct150", type: "percent", value: 150, min: 100000, expiry: "future" }], steps: [apply(B("{{fx:pct150}}", 100000), { expect: "capture" })] },
  "TC-FR09-029": { auth: "none" },
  "TC-FR09-030": { auth: "malformed" },
  "TC-FR09-031": { auth: "expired" },
  "TC-FR09-034": { steps: [apply(B("SAVE10", 500000, "{{testUserIdStr}}"), { expect: "capture" })] },
  "TC-FR09-035": { oracleOverride: "INCOMPLETE", expected: "Exploratory: nonexistent body user_id handling is unspecified; capture status/body only. Safety invariant: no discount that C1–C5 would deny for the JWT user." },
  "TC-FR09-036": { usage: [U("SAVE10", 1)], steps: [apply(B("SAVE10", 500000, "{{otherUserId}}"), { expect: "reject", usageUnchanged: true })] },
  "TC-FR09-037": { usage: [U("SAVE10", 1, "other")], steps: [apply(B("SAVE10", 500000, "{{otherUserId}}"), { expect: "success" })] },
  "TC-FR09-038": { oracleOverride: "INCOMPLETE", expected: "Exploratory: body user_id = 0 handling is unspecified; capture status/body only." },
  "TC-FR09-039": { auth: "admin", steps: [apply(B("SAVE10", 500000, "{{adminUserId}}"), { expect: "success" })] },
  "TC-FR09-040": { assertZeroBefore: true },
  "TC-FR09-041": { usage: [U("VIP100", 1)], steps: [apply(B("VIP100", 400000), { expect: "success" })] },
  "TC-FR09-042": { usage: [U("SAVE10", 1)] },
  "TC-FR09-043": { usage: [U("VIP100", 3)], steps: [apply(B("VIP100", 400000), { expect: "reject" })] },
  "TC-FR09-044": { usage: [U("BIGBUY", 1)] },
  "TC-FR09-045": { usage: [U("SAVE10", 1, "other")] },
  "TC-FR09-046": { tablesUnchanged: true, steps: [apply(B("' OR '1'='1", 500000), { expect: "reject" })] },
  "TC-FR09-047": { uiPending: true },
  "TC-FR09-048": { schema: true },
  "TC-FR09-049": { schema: true },
  "TC-FR09-050": { steps: [apply(B("NOPE-SCHEMA-{{runId}}", 500000), { expect: "capture" })] },
  "TC-FR09-051": { steps: [apply(B("SAVE10", 500000), { expect: "capture" })] },
};

function buildAiCase(row, audit) {
  const review = audit.map.get(row._id);
  const o = overrides[row._id] || {};
  const expectMode = o.oracleOverride ? "exploratory" : row.expectMode;
  const defaultExpect = expectMode === "success" ? "success" : expectMode === "reject" ? "reject" : "capture";
  const steps = o.steps || [apply(row.body, { expect: defaultExpect })];
  if (o.schema) steps[0].schema = true;
  const needsOther = JSON.stringify([steps, o.usage || []]).includes("otherUserId") || (o.usage || []).some((u) => u.who === "other");
  return {
    ...row,
    oracle: o.oracleOverride || row.oracle,
    expectMode,
    expected: o.expected || row.expected,
    body: steps[0].body,
    audit: review.verdict,
    reasoning: review.reasoning,
    studentFix: review.studentFix,
    exec: {
      auth: o.auth || "user",
      coupons: o.coupons || [],
      usage: o.usage || [],
      steps,
      needsOther,
      assertZeroBefore: !!o.assertZeroBefore,
      tablesUnchanged: !!o.tablesUnchanged,
      uiPending: !!o.uiPending,
    },
  };
}

// ---------- student-authored cases (Stage 7) ----------
function studentCases() {
  const rows = new Map(tableRows(read(path.join(caseDir, "student-added.md")), /^\| TC-FR09-\d{3} \|/).map((r) => [r[0], r]));
  const base = { source: "Student", audit: "STUDENT-AUTHORED", reasoning: "", studentFix: "", actualStatus: "", actualResult: "", evidence: "", bugId: "", executionMode: "newman" };
  const defs = [
    {
      id: "TC-FR09-052", desc: "bigbuy-exact-minimum-fixed", oracle: "NORMATIVE", expectMode: "success",
      exec: { auth: "user", coupons: [], usage: [], needsOther: false, steps: [
        apply(B("BIGBUY", 500000), { expect: "success", label: "exact minimum 500000" }),
        apply(B("BIGBUY", 499999), { expect: "reject", label: "one below minimum 499999" }),
      ] },
    },
    {
      id: "TC-FR09-053", desc: "usage-transition-across-limit", oracle: "NORMATIVE", expectMode: "success",
      exec: { auth: "user", coupons: [], usage: [], needsOther: false, steps: [
        apply(B("SAVE10", 500000), { expect: "success", label: "apply before any usage" }),
        { action: "record-usage", code: "SAVE10", label: "record one use via POST /api/coupon-usage" },
        apply(B("SAVE10", 500000), { expect: "reject", label: "apply after usage reaches the limit" }),
      ] },
    },
    {
      id: "TC-FR09-054", desc: "replay-consistent-with-usage-snapshot", oracle: "NORMATIVE", expectMode: "success",
      exec: { auth: "user", coupons: [], usage: [], needsOther: false, steps: [
        apply(B("SAVE10", 500000), { expect: "by-usage", label: "first identical apply" }),
        apply(B("SAVE10", 500000), { expect: "by-usage", label: "replayed identical apply" }),
      ] },
    },
    {
      id: "TC-FR09-055", desc: "rejected-apply-has-no-usage-side-effect", oracle: "NORMATIVE", expectMode: "reject",
      exec: { auth: "user", coupons: [], usage: [U("SAVE10", 1, "other")], needsOther: true, tablesUnchanged: true, steps: [
        apply(B("SAVE10", 299999), { expect: "reject", usageUnchanged: true, label: "zero-usage user, below minimum (C3)" }),
        apply(B("SAVE10", 500000, "{{otherUserId}}"), { expect: "reject", as: "other", usageUnchanged: true, label: "at-limit user (C5)" }),
      ] },
    },
    {
      id: "TC-FR09-056", desc: "forged-jwt-signature-and-alg-none", oracle: "NORMATIVE", expectMode: "reject",
      exec: { auth: "bad-signature", coupons: [], usage: [], needsOther: false, steps: [
        apply(B("SAVE10", 500000), { expect: "reject", auth: "bad-signature", label: "tampered signature" }),
        apply(B("SAVE10", 500000), { expect: "reject", auth: "alg-none", label: "alg none" }),
      ] },
    },
    {
      id: "TC-FR09-057", desc: "empty-and-malformed-body-then-recovery", oracle: "NORMATIVE", expectMode: "reject",
      exec: { auth: "user", coupons: [], usage: [], needsOther: false, steps: [
        { rawBody: "{}", expect: "reject", label: "empty JSON object" },
        { rawBody: '{"code": "SAVE10", "total_amount": ', expect: "reject", label: "unparseable JSON" },
        { noBody: true, expect: "reject", label: "no body at all" },
        apply(B("SAVE10", 500000), { expect: "success-shape", label: "valid request still served" }),
      ] },
    },
    {
      id: "TC-FR09-058", desc: "expiry-cutoff-yesterday-tomorrow-today", oracle: "NORMATIVE", expectMode: "mixed",
      exec: { auth: "user", needsOther: false, usage: [], coupons: [
        { key: "yday", type: "percent", value: 10, min: 100000, expiry: "yesterday" },
        { key: "tmrw", type: "percent", value: 10, min: 100000, expiry: "tomorrow" },
        { key: "today", type: "percent", value: 10, min: 100000, expiry: "today" },
      ], steps: [
        apply(B("{{fx:yday}}", 500000), { expect: "reject", label: "expired yesterday" }),
        apply(B("{{fx:tmrw}}", 500000), { expect: "success", label: "expires tomorrow" }),
        apply(B("{{fx:today}}", 500000), { expect: "capture", label: "expires today (no time-of-day rule; INCOMPLETE)" }),
      ] },
    },
  ];
  return defs.map((d) => {
    const r = rows.get(d.id);
    if (!r) throw new Error(`student-added.md missing ${d.id}`);
    const [id, category, requirement, input, expected, setup, why] = r;
    return {
      ...base, _id: id, _desc: d.desc, category, risk: d.desc, requirement, inputSummary: input,
      precondition: setup, body: d.exec.steps[0].body || null, oracle: d.oracle, expectMode: d.expectMode,
      expectStatus: null, expected, assertions: [], authMode: d.exec.auth, fixture: setup, usageSeed: "see exec",
      cleanup: setup, whyAiMissed: why, exec: { assertZeroBefore: false, tablesUnchanged: false, uiPending: false, ...d.exec },
    };
  });
}

// ---------- collection ----------
const lines = (s) => s.trim().split("\n");
const script = (type, body) => ({ listen: type, script: { type: "text/javascript", exec: lines(`${engineSource}\n${body}`) } });
const bodyJson = (raw) => ({ mode: "raw", raw, options: { raw: { language: "json" } } });
const jsonHeader = [{ key: "Content-Type", value: "application/json" }];

const loginPre = `
pm.collectionVariables.set('ctx', '');
`;
const loginTest = `
pm.test('00 admin login returns 200 with a token', () => {
  pm.expect(pm.response.code).to.eql(200);
  const body = pm.response.json();
  pm.expect(body.token).to.be.a('string').and.not.empty;
  pm.collectionVariables.set('adminToken', body.token);
  pm.collectionVariables.set('adminId', String(body.user.id));
});
`;

const setupPre = `
const cfg = F9.caseData();
const ex = cfg.exec;
const caseNo = cfg._id.slice(-3);
const runId = pm.collectionVariables.get('runId');
const ctx = { runId, caseId: cfg._id, errors: [], createdUserIds: [], createdEmails: [], createdCouponIds: [], couponDefs: {}, couponIds: {}, fxCodes: {},
  admin: { id: Number(pm.collectionVariables.get('adminId')), token: pm.collectionVariables.get('adminToken') } };
const base = F9.baseUrl();
const adminH = F9.bearer(ctx.admin.token);
const fail = (msg) => ctx.errors.push(msg);

const makeUser = async (tag) => {
  const email = 'fr09.' + caseNo + '.' + runId + '.' + tag + '@example.test';
  const password = pm.environment.get('registrationPassword');
  const reg = await F9.send('POST', base + '/api/register', { json: { name: 'FR09 ' + caseNo + ' ' + tag, email, password } });
  const regBody = F9.parse(reg.text) || {};
  if (reg.status !== 200 || !regBody.id) { fail('register ' + tag + ' status ' + reg.status); return null; }
  ctx.createdUserIds.push(regBody.id); ctx.createdEmails.push(email);
  const login = await F9.send('POST', base + '/api/login', { json: { email, password } });
  const lb = F9.parse(login.text) || {};
  if (login.status !== 200 || !lb.token) { fail('login ' + tag + ' status ' + login.status); return null; }
  return { id: regBody.id, token: lb.token, email };
};

(async () => {
  ctx.testUser = await makeUser('t');
  if (ex.needsOther) ctx.otherUser = await makeUser('o');
  const existing = F9.parse((await F9.send('GET', base + '/api/coupons', { headers: adminH })).text) || [];
  for (const c of existing) ctx.couponIds[c.code] = c.id;
  for (const fx of ex.coupons) {
    const code = 'FR09_' + caseNo + '_' + fx.key + '_' + runId;
    const payload = { code, type: fx.type, discount_value: fx.value, min_order_amount: fx.min, expired_at: F9.expiryFor(fx.expiry), max_uses_per_user: fx.max || 1 };
    const r = await F9.send('POST', base + '/api/admin/coupons', { headers: adminH, json: payload });
    const rb = F9.parse(r.text) || {};
    if (r.status !== 200 || !rb.id) { fail('create coupon ' + fx.key + ' status ' + r.status); continue; }
    ctx.createdCouponIds.push(rb.id); ctx.couponIds[code] = rb.id; ctx.fxCodes[fx.key] = code;
    ctx.couponDefs[code] = { type: fx.type, value: fx.value, min: fx.min, max: fx.max || 1 };
    if (fx.inactive) {
      const d = await F9.send('POST', F9.helperUrl() + '/deactivate', { json: { code } });
      if (d.status !== 200 || (F9.parse(d.text) || {}).changes !== 1) fail('deactivate ' + fx.key);
    }
  }
  for (const u of ex.usage) {
    const who = u.who === 'other' ? ctx.otherUser : ctx.testUser;
    const code = F9.resolveText(u.code, ctx);
    const couponId = ctx.couponIds[code];
    if (!who || !couponId) { fail('usage seed prerequisites for ' + u.code); continue; }
    for (let i = 0; i < u.times; i++) {
      const r = await F9.send('POST', base + '/api/coupon-usage', { headers: F9.bearer(who.token), json: { coupon_id: couponId } });
      if (r.status !== 200) fail('seed usage ' + u.code + ' status ' + r.status);
    }
  }
  F9.setCtx(ctx);
})();
`;
const setupTest = `
const ctx = F9.getCtx();
pm.test(F9.caseData()._id + ' setup: fixtures created without error', () => pm.expect(ctx.errors || ['ctx missing'], (ctx.errors || []).join('; ')).to.eql([]));
pm.test(F9.caseData()._id + ' setup: run-scoped test user exists', () => pm.expect(ctx.testUser && ctx.testUser.id).to.be.a('number'));
`;

const targetPre = `
const cfg = F9.caseData();
const ctx = F9.getCtx();
const setupOk = ctx.errors && ctx.errors.length === 0 && ctx.testUser;
pm.variables.set('setupOk', setupOk ? '1' : '0');
if (setupOk) (async () => {
  const step = cfg.exec.steps[0];
  const body = F9.bodyText(step, ctx);
  pm.request.body.update({ mode: 'raw', raw: body });
  const token = await F9.tokenFor(step, cfg.exec, ctx);
  pm.request.headers.remove('Authorization');
  if (token) pm.request.headers.upsert({ key: 'Authorization', value: 'Bearer ' + token });
  const code = F9.codeOf(step, ctx);
  const before = { code, usage: await F9.usageCount(ctx, F9.userOf(step, ctx), code), tables: await F9.tables() };
  pm.variables.set('before', JSON.stringify(before));
})();
`;

const targetTest = `
const cfg = F9.caseData();
const id = cfg._id;
const ex = cfg.exec;
const ctx = F9.getCtx();
const base = F9.baseUrl();
const records = [];

const post = async (step, rec, beforeStep) => {
  const user = F9.userOf(step, ctx);
  const after = await F9.usageCount(ctx, user, beforeStep.code);
  rec.usageAfter = after;
  if (step.usageUnchanged) pm.test(rec.prefix + ': coupon usage count unchanged by a rejected apply', () => pm.expect(after, 'before ' + beforeStep.usage + ' after ' + after).to.eql(beforeStep.usage));
};

(async () => {
  pm.test(id + ' setup completed (otherwise the case cannot give a verdict)', () => pm.expect(pm.variables.get('setupOk')).to.eql('1'));
  if (pm.variables.get('setupOk') !== '1') return;
  const tablesBefore = F9.parse(pm.variables.get('before')).tables;
  const first = ex.steps[0];
  const before1 = F9.parse(pm.variables.get('before'));
  const prefix1 = id + (ex.steps.length > 1 ? ' step1 (' + (first.label || '') + ')' : '');
  if (ex.assertZeroBefore) pm.test(id + ': seeded usage count is explicitly zero before apply', () => pm.expect(before1.usage).to.eql(0));
  const r1 = F9.evaluate(prefix1, first, { status: pm.response.code, contentType: pm.response.headers.get('Content-Type') || '', text: pm.response.text() }, ctx, before1);
  r1.prefix = prefix1;
  await post(first, r1, before1);
  records.push(r1);

  for (let i = 1; i < ex.steps.length; i++) {
    const step = ex.steps[i];
    const prefix = id + ' step' + (i + 1) + ' (' + (step.label || '') + ')';
    if (step.action === 'record-usage') {
      const user = F9.userOf(step, ctx);
      const r = await F9.send('POST', base + '/api/coupon-usage', { headers: F9.bearer(user.token), json: { coupon_id: ctx.couponIds[step.code] } });
      pm.test(prefix + ': usage recorded through POST /api/coupon-usage', () => pm.expect(F9.ok2xx(r.status), 'status ' + r.status).to.be.true);
      records.push({ prefix, label: step.label, action: step.action, status: r.status });
      continue;
    }
    const token = await F9.tokenFor(step, ex, ctx);
    const code = F9.codeOf(step, ctx);
    const beforeStep = { code, usage: await F9.usageCount(ctx, F9.userOf(step, ctx), code) };
    const headers = token ? F9.bearer(token) : {};
    const resp = (step.noBody)
      ? await F9.send('POST', base + '/api/apply-coupon', { headers })
      : await F9.send('POST', base + '/api/apply-coupon', { headers, raw: F9.bodyText(step, ctx) });
    const rec = F9.evaluate(prefix, step, resp, ctx, beforeStep);
    rec.prefix = prefix;
    await post(step, rec, beforeStep);
    records.push(rec);
  }
  if (ex.tablesUnchanged) {
    const tablesAfter = await F9.tables();
    pm.test(id + ': coupons, coupon_usage and users table counts unchanged by rejected requests', () => pm.expect(tablesAfter, JSON.stringify(tablesAfter)).to.eql(tablesBefore));
  }
  if (ex.uiPending) pm.test(id + ': SEC-04 UI rendering evidence collected (pending human UI verification)', () => pm.expect.fail('UI evidence not collected by this API run'));
  await F9.record({ runId: ctx.runId, caseId: id, iteration: pm.info.iteration, oracle: cfg.oracle, steps: records });
})();
`;

const cleanupPre = `
const ctx = F9.getCtx();
const base = F9.baseUrl();
const adminH = F9.bearer(ctx.admin.token);
const out = { couponDeletes: [], userDeletes: [], removedUsage: null };
(async () => {
  for (const cid of ctx.createdCouponIds || []) out.couponDeletes.push((await F9.send('DELETE', base + '/api/admin/coupons/' + cid, { headers: adminH })).status);
  for (const uid of ctx.createdUserIds || []) out.userDeletes.push((await F9.send('DELETE', base + '/api/admin/users/' + uid, { headers: adminH })).status);
  const cleaned = await F9.send('POST', F9.helperUrl() + '/cleanup', { json: { userIds: ctx.createdUserIds || [], couponIds: ctx.createdCouponIds || [] } });
  out.removedUsage = (F9.parse(cleaned.text) || {}).removedUsageRows;
  out.usageRowsLeft = (F9.parse((await F9.send('POST', F9.helperUrl() + '/usage-rows', { json: { userIds: ctx.createdUserIds || [] } })).text) || {}).count;
  const users = F9.parse((await F9.send('GET', base + '/api/admin/users', { headers: adminH })).text) || [];
  out.emailsLeft = users.filter((u) => (ctx.createdEmails || []).includes(u.email)).length;
  pm.variables.set('cleanup', JSON.stringify(out));
})();
`;
const cleanupTest = `
const ctx = F9.getCtx();
const out = F9.parse(pm.variables.get('cleanup') || '') || {};
const id = F9.caseData()._id;
const codes = Object.values(ctx.fxCodes || {});
const coupons = pm.response.json();
pm.test(id + ' cleanup: every run-scoped coupon is gone from GET /api/coupons', () => pm.expect(coupons.filter((c) => codes.includes(c.code))).to.eql([]));
pm.test(id + ' cleanup: run-scoped users deleted and absent from admin list', () => pm.expect(out.emailsLeft, JSON.stringify(out)).to.eql(0));
pm.test(id + ' cleanup: no coupon_usage rows remain for run-scoped users', () => pm.expect(out.usageRowsLeft, JSON.stringify(out)).to.eql(0));
`;

function buildCollection() {
  const req = (name, method, url, extra = {}) => ({ name, request: { method, header: extra.header || [], url, body: extra.body }, event: extra.events });
  return {
    info: {
      name: "HW06 FR-09 POST /api/apply-coupon",
      description: "FR-09 reviewed suite: 51 audited AI cases + 7 student cases. Data-driven; per-case users/coupons/usage fixtures with cleanup. Every request carries X-Student-Id: 23120170.",
      schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    event: [
      { listen: "prerequest", script: { type: "text/javascript", exec: lines(`
const sid = pm.collectionVariables.get('studentId');
pm.request.headers.upsert({ key: 'X-Student-Id', value: sid });
if (!pm.collectionVariables.get('runId')) pm.collectionVariables.set('runId', String(Date.now()));
pm.variables.set('runId', pm.collectionVariables.get('runId'));
console.log('FR09_HEADER_EVIDENCE ' + pm.iterationData.get('_id') + ' ' + pm.request.method + ' ' + pm.request.url + ' X-Student-Id=' + sid);`) } },
      { listen: "test", script: { type: "text/javascript", exec: lines(`pm.test('X-Student-Id header is present', () => pm.expect(pm.request.headers.get('X-Student-Id')).to.eql('23120170'));`) } },
    ],
    variable: [
      { key: "studentId", value: "23120170" }, { key: "helperUrl", value: "http://127.0.0.1:3100" },
      { key: "adminToken", value: "" }, { key: "adminId", value: "" }, { key: "ctx", value: "" }, { key: "runId", value: "" },
    ],
    item: [
      req("00 Harness — Admin Login", "POST", "{{baseUrl}}/api/login", {
        header: jsonHeader, body: bodyJson('{"email":"{{adminEmail}}","password":"{{adminPassword}}"}'),
        events: [script("prerequest", loginPre), script("test", loginTest)],
      }),
      req("01 Setup — Case Fixtures (users, coupons, usage)", "GET", "{{baseUrl}}/api/coupons", {
        header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }], events: [script("prerequest", setupPre), script("test", setupTest)],
      }),
      req("02 Target — POST /api/apply-coupon", "POST", "{{baseUrl}}/api/apply-coupon", {
        header: jsonHeader, body: bodyJson("{}"), events: [script("prerequest", targetPre), script("test", targetTest)],
      }),
      req("03 Cleanup — Remove Fixtures and Verify", "GET", "{{baseUrl}}/api/coupons", {
        header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }], events: [script("prerequest", cleanupPre), script("test", cleanupTest)],
      }),
    ],
  };
}

// ---------- main ----------
const audit = parseAudit();
const ai = JSON.parse(read(aiPath));
if (ai.length !== 51) throw new Error(`Expected 51 AI cases in ${aiPath}`);
const cases = [...ai.map((row) => buildAiCase(row, audit)), ...studentCases()];
if (new Set(cases.map((c) => c._id)).size !== 58) throw new Error("Case IDs are not unique");
write(reviewedPath, JSON.stringify(cases, null, 2));
write(collectionPath, JSON.stringify(buildCollection(), null, 2));

const normative = cases.filter((c) => c.oracle === "NORMATIVE").length;
const md = [
  "# FR-09 Reviewed Suite (executable inventory)",
  "",
  "Built by `api-tests/scripts/build-fr09-reviewed-suite.js` from the 51 audited AI cases and the 7 student cases.",
  "Human verdicts are copied from `audit.md`; the two `INVALID` success oracles (035, 038) are executed as exploratory `INCOMPLETE`.",
  "",
  `| Metric | Count |\n|---|---:|\n| AI-generated | 51 |\n| Student-added | 7 |\n| Total executable | ${cases.length} |\n| Normative oracle | ${normative} |\n| Exploratory / INCOMPLETE oracle | ${cases.length - normative} |`,
  "",
  "| ID | Source | Audit | Oracle | Steps | Auth | Fixtures |",
  "|---|---|---|---|---:|---|---|",
  ...cases.map((c) => `| ${c._id} | ${c.source} | ${c.audit} | ${c.oracle} | ${c.exec.steps.length} | ${c.exec.auth} | ${[...c.exec.coupons.map((x) => `coupon:${x.key}`), ...c.exec.usage.map((u) => `usage:${u.code}x${u.times}(${u.who})`), c.exec.needsOther ? "other-user" : ""].filter(Boolean).join(", ") || "seeded coupons"} |`),
].join("\n");
write(path.join(caseDir, "reviewed-suite.md"), md);
console.log(JSON.stringify({ cases: cases.length, normative, exploratory: cases.length - normative }));
