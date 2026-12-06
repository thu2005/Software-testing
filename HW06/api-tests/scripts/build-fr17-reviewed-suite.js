// Builds the FR-17 reviewed suite (59 audited AI cases + student cases) and the Postman collection.
// Inputs: data/fr17-cases.json, test-cases/fr17/audit.md, test-cases/fr17/student-added.md
// Outputs: data/fr17-reviewed-cases.json, collections/HW06-FR17.postman_collection.json, test-cases/fr17/reviewed-suite.md
const fs = require("fs");
const path = require("path");

const hwRoot = path.resolve(__dirname, "../..");
const caseDir = path.join(hwRoot, "test-cases", "fr17");
const aiPath = path.join(hwRoot, "api-tests", "data", "fr17-cases.json");
const reviewedPath = path.join(hwRoot, "api-tests", "data", "fr17-reviewed-cases.json");
const collectionPath = path.join(hwRoot, "api-tests", "collections", "HW06-FR17.postman_collection.json");
const engine = fs.readFileSync(path.join(__dirname, "fr17-engine.js"), "utf8");

const read = (f) => fs.readFileSync(f, "utf8");
const write = (f, c) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c.endsWith("\n") ? c : `${c}\n`, "utf8"); };
const tableRows = (md, re) => md.split(/\r?\n/).filter((l) => re.test(l)).map((l) => l.slice(1, -1).split("|").map((c) => c.trim().replaceAll("\\|", "|")));

function parseAudit() {
  const map = new Map(tableRows(read(path.join(caseDir, "audit.md")), /^\| TC-FR17-\d{3} \|/).map(([id, verdict, reasoning, studentFix]) => [id, { verdict, reasoning, studentFix }]));
  if (map.size !== 59) throw new Error(`Expected 59 audit rows, found ${map.size}`);
  const counts = {};
  for (const [id, r] of map) { if (!["VALID", "INVALID", "INCOMPLETE"].includes(r.verdict)) throw new Error(`${id} bad verdict`); counts[r.verdict] = (counts[r.verdict] || 0) + 1; }
  return { map, counts };
}

const BASE = { code: "{{code}}", type: "percent", discount_value: 15, min_order_amount: 200000, expired_at: "2099-12-31", max_uses_per_user: 1 };
const create = (body, extra = {}) => ({ kind: "create", body: { ...BASE, ...body }, ...extra });

const overrides = {
  "TC-FR17-007": { steps: [create({ code: "SAVE10" }, { expect: "reject" })] },
  "TC-FR17-006": { steps: [create({ code: 777123 }, { expect: "reject" })] },
  "TC-FR17-049": { auth: "user", needsUser: true },
  "TC-FR17-050": { steps: [create({ code: "X' OR '1'='1-{{code}}" }, { expect: "capture", verbatim: true, tablesIntact: true })] },
  "TC-FR17-051": { steps: [create({ type: "percent'; DROP TABLE coupons;--" }, { expect: "reject", tablesIntact: true })] },
  "TC-FR17-052": { uiPending: true },
  "TC-FR17-057": { precreate: true },
  "TC-FR17-058": { precreate: true, deleteAfterPrecreate: true },
};

function buildAiCase(row, audit) {
  const review = audit.map.get(row._id);
  const o = overrides[row._id] || {};
  const capture = review.verdict !== "VALID";
  const expect = capture ? "capture" : row.expectMode === "success" ? "success" : "reject";
  const body = { ...row.body };
  const steps = o.steps || [{ kind: "create", body, expect }];
  if (capture) for (const s of steps) if (s.expect !== "capture") s.expect = "capture";
  return {
    ...row, oracle: capture ? "INCOMPLETE" : row.oracle, expectMode: capture ? "exploratory" : row.expectMode,
    audit: review.verdict, reasoning: review.reasoning, studentFix: review.studentFix,
    exec: { auth: o.auth || row.authMode, needsUser: !!o.needsUser, precreate: !!o.precreate, deleteAfterPrecreate: !!o.deleteAfterPrecreate, uiPending: !!o.uiPending, steps },
  };
}

function studentCases() {
  const rows = new Map(tableRows(read(path.join(caseDir, "student-added.md")), /^\| TC-FR17-\d{3} \|/).map((r) => [r[0], r]));
  const base = { source: "Student", audit: "STUDENT-AUTHORED", reasoning: "", studentFix: "", actualStatus: "", actualResult: "", evidence: "", bugId: "", executionMode: "newman", expectStatus: null, assertions: [] };
  const defs = [
    { id: "TC-FR17-060", desc: "concurrent-duplicate-create", oracle: "NORMATIVE", mode: "success", exec: { auth: "admin", steps: [create({}, { expect: "success", label: "baseline create with the run code" }), { kind: "concurrent", label: "two simultaneous identical creates", body: { ...BASE, code: "{{code:c}}" }, expect: "one-accepted" }] } },
    { id: "TC-FR17-061", desc: "expiry-date-boundary-round-trip", oracle: "NORMATIVE", mode: "success", exec: { auth: "admin", steps: [
      create({ expired_at: "2099-12-31" }, { expect: "success", label: "last day of year" }),
      create({ code: "{{code:b}}", expired_at: "2096-02-29" }, { expect: "success", label: "leap day" }),
      create({ code: "{{code:c}}", expired_at: "2099-12-31T23:59:59+07:00" }, { expect: "capture", label: "date-time with offset (INCOMPLETE)" }),
    ] } },
    { id: "TC-FR17-062", desc: "stored-coupon-usable-by-apply", oracle: "NORMATIVE", mode: "success", exec: { auth: "admin", needsUser: true, steps: [
      create({ type: "fixed", discount_value: 30000, min_order_amount: 100000, max_uses_per_user: 2 }, { expect: "success", label: "create fixed coupon" }),
      { kind: "apply", label: "apply the created coupon with total 200000", total: 200000, expect: "apply-30000-170000" },
    ] } },
    { id: "TC-FR17-063", desc: "max-uses-large-integer-boundary", oracle: "NORMATIVE", mode: "success", exec: { auth: "admin", steps: [
      create({ max_uses_per_user: 2147483647 }, { expect: "success", label: "2^31-1" }),
      create({ code: "{{code:b}}", max_uses_per_user: 9007199254740991 }, { expect: "success", label: "2^53-1" }),
    ] } },
    { id: "TC-FR17-064", desc: "non-admin-claims-admin-role", oracle: "NORMATIVE", mode: "reject", exec: { auth: "user", needsUser: true, steps: [
      create({ role: "admin" }, { expect: "reject", auth: "user", label: "body role = admin" }),
      create({ code: "{{code:b}}" }, { expect: "reject", auth: "user", headers: { "X-Role": "admin" }, label: "X-Role: admin header" }),
    ] } },
    { id: "TC-FR17-065", desc: "duplicate-seeded-code-no-collateral-change", oracle: "NORMATIVE", mode: "reject", exec: { auth: "admin", steps: [
      create({ code: "SAVE10", type: "fixed", discount_value: 1, min_order_amount: 1, expired_at: "2111-11-11", max_uses_per_user: 9 }, { expect: "reject", label: "re-create SAVE10 with different values" }),
    ] } },
  ];
  return defs.map((d) => {
    const r = rows.get(d.id);
    if (!r) throw new Error(`student-added.md missing ${d.id}`);
    const [id, category, requirement, input, expected, setup, why] = r;
    return { ...base, _id: id, _desc: d.desc, category, risk: d.desc, requirement, inputSummary: input, precondition: setup, body: d.exec.steps[0].body, oracle: d.oracle, expectMode: d.mode, expected, authMode: d.exec.auth, fixture: setup, cleanup: setup, whyAiMissed: why, exec: { needsUser: false, precreate: false, deleteAfterPrecreate: false, uiPending: false, ...d.exec } };
  });
}

// ---------- collection scripts ----------
const lines = (s) => s.trim().split("\n");
const script = (type, body) => ({ listen: type, script: { type: "text/javascript", exec: lines(`${engine}\n${body}`) } });
const bodyJson = (raw) => ({ mode: "raw", raw, options: { raw: { language: "json" } } });
const jsonHeader = [{ key: "Content-Type", value: "application/json" }];

const loginTest = `
pm.test('00 admin login returns 200 with a token', () => {
  pm.expect(pm.response.code).to.eql(200);
  const b = pm.response.json();
  pm.expect(b.token).to.be.a('string').and.not.empty;
  pm.collectionVariables.set('adminToken', b.token);
  pm.collectionVariables.set('adminId', String(b.user.id));
});`;

const setupPre = `
const cfg = F17.caseData();
const ex = cfg.exec;
const caseNo = cfg._id.slice(-3);
const runId = pm.collectionVariables.get('runId');
const base = F17.baseUrl();
const ctx = { runId, caseId: cfg._id, code: 'FR17_' + caseNo + '_' + runId, errors: [], createdUserIds: [],
  admin: { id: Number(pm.collectionVariables.get('adminId')), token: pm.collectionVariables.get('adminToken') } };
const fail = (m) => ctx.errors.push(m);
(async () => {
  if (ex.needsUser) {
    const email = 'fr17.' + caseNo + '.' + runId + '@example.test', password = pm.environment.get('registrationPassword');
    const reg = await F17.send('POST', base + '/api/register', { json: { name: 'FR17 ' + caseNo, email, password } });
    const rb = F17.parse(reg.text) || {};
    if (reg.status !== 200 || !rb.id) fail('register user status ' + reg.status);
    else {
      ctx.createdUserIds.push(rb.id);
      const lg = await F17.send('POST', base + '/api/login', { json: { email, password } });
      const lb = F17.parse(lg.text) || {};
      if (lg.status !== 200 || !lb.token) fail('login user status ' + lg.status); else ctx.user = { id: rb.id, token: lb.token };
    }
  }
  ctx.baseList = await F17.listCoupons(ctx);
  if (ex.precreate) {
    const body = Object.assign({}, ex.steps[0].body);
    const r = await F17.send('POST', base + '/api/admin/coupons', { headers: F17.bearer(ctx.admin.token), raw: F17.bodyText({ body }, ctx) });
    if (!F17.ok2xx(r.status)) fail('precreate status ' + r.status);
    const after = await F17.listCoupons(ctx);
    const ids = new Set(ctx.baseList.map((c) => c.id));
    const added = after.filter((c) => !ids.has(c.id));
    if (added.length !== 1) fail('precreate added ' + added.length);
    if (ex.deleteAfterPrecreate && added.length === 1) {
      const d = await F17.send('DELETE', base + '/api/admin/coupons/' + added[0].id, { headers: F17.bearer(ctx.admin.token) });
      if (!F17.ok2xx(d.status)) fail('delete after precreate status ' + d.status);
      if (F17.canon(await F17.listCoupons(ctx)) !== F17.canon(ctx.baseList)) fail('list differs after delete');
    }
  }
  F17.setCtx(ctx);
})();`;
const setupTest = `
const ctx = F17.getCtx();
const id = F17.caseData()._id;
pm.test(id + ' setup: fixtures created without error', () => pm.expect(ctx.errors || ['ctx missing'], (ctx.errors || []).join('; ')).to.eql([]));`;

const targetPre = `
const cfg = F17.caseData();
const ctx = F17.getCtx();
const ok = ctx.errors && ctx.errors.length === 0;
pm.variables.set('setupOk', ok ? '1' : '0');
if (ok) (async () => {
  const step = cfg.exec.steps[0];
  pm.request.body.update({ mode: 'raw', raw: F17.bodyText(step, ctx) });
  const token = await F17.tokenFor(step, cfg.exec, ctx);
  pm.request.headers.remove('Authorization');
  if (token) pm.request.headers.upsert({ key: 'Authorization', value: 'Bearer ' + token });
  for (const k of Object.keys(step.headers || {})) pm.request.headers.upsert({ key: k, value: step.headers[k] });
  pm.variables.set('before', JSON.stringify({ list: await F17.listCoupons(ctx), tables: await F17.tables() }));
})();`;

const targetTest = `
const cfg = F17.caseData();
const id = cfg._id, ex = cfg.exec, ctx = F17.getCtx(), base = F17.baseUrl();
const records = [];
(async () => {
  pm.test(id + ' setup completed (otherwise the case cannot give a verdict)', () => pm.expect(pm.variables.get('setupOk')).to.eql('1'));
  if (pm.variables.get('setupOk') !== '1') return;
  const multi = ex.steps.length > 1;
  for (let i = 0; i < ex.steps.length; i++) {
    const step = ex.steps[i];
    const prefix = id + (multi ? ' step' + (i + 1) + ' (' + (step.label || '') + ')' : '');
    if (i === 0 && step.kind === 'create') {
      const before = F17.parse(pm.variables.get('before'));
      records.push(await F17.evaluate(prefix, step, { status: pm.response.code, contentType: pm.response.headers.get('Content-Type') || '', text: pm.response.text() }, ctx, before));
      continue;
    }
    const before = { list: await F17.listCoupons(ctx), tables: await F17.tables() };
    if (step.kind === 'create') {
      const token = await F17.tokenFor(step, ex, ctx);
      const headers = Object.assign({}, token ? F17.bearer(token) : {}, step.headers || {});
      const resp = await F17.send('POST', base + '/api/admin/coupons', { headers, raw: F17.bodyText(step, ctx) });
      records.push(await F17.evaluate(prefix, step, resp, ctx, before));
    } else if (step.kind === 'concurrent') {
      const headers = F17.bearer(ctx.admin.token), raw = F17.bodyText(step, ctx);
      const rs = await Promise.all([F17.send('POST', base + '/api/admin/coupons', { headers, raw }), F17.send('POST', base + '/api/admin/coupons', { headers, raw })]);
      const after = await F17.listCoupons(ctx);
      const sub = F17.parse(raw);
      const matching = after.filter((c) => c.code === sub.code);
      const accepted = rs.filter((r) => F17.ok2xx(r.status)).length;
      pm.test(prefix + ': exactly one of two concurrent creates is accepted', () => pm.expect(accepted, 'statuses ' + rs.map((r) => r.status).join(',')).to.eql(1));
      pm.test(prefix + ': exactly one coupon with the code exists', () => pm.expect(matching.length).to.eql(1));
      records.push({ prefix, label: step.label, kind: step.kind, statuses: rs.map((r) => r.status), matching: matching.length });
    } else if (step.kind === 'apply') {
      const created = ctx.lastCreatedCode;
      const code = F17.resolveText(ex.steps[0].body.code, ctx);
      const r = await F17.send('POST', base + '/api/apply-coupon', { headers: F17.bearer(ctx.user.token), json: { code, total_amount: step.total, user_id: ctx.user.id } });
      const b = F17.parse(r.text) || {};
      pm.test(prefix + ': stored coupon is accepted by apply-coupon (2xx)', () => pm.expect(F17.ok2xx(r.status), 'status ' + r.status).to.be.true);
      pm.test(prefix + ': discount_amount = 30000 from the stored fixed value', () => pm.expect(b.discount_amount).to.eql(30000));
      pm.test(prefix + ': final_amount = 170000', () => pm.expect(b.final_amount).to.eql(170000));
      records.push({ prefix, label: step.label, kind: step.kind, status: r.status, discount: b.discount_amount, final: b.final_amount });
    }
  }
  if (ex.uiPending) pm.test(id + ': SEC-04 UI rendering evidence collected (pending human UI verification)', () => pm.expect.fail('UI evidence not collected by this API run'));
  await F17.send('POST', F17.helperUrl() + '/record', { json: { runId: ctx.runId, caseId: id, iteration: pm.info.iteration, oracle: cfg.oracle, steps: records } });
})();`;

const cleanupPre = `
const ctx = F17.getCtx();
const base = F17.baseUrl(), adminH = F17.bearer(ctx.admin.token);
const out = { deletedCoupons: [], deletedUsers: [] };
(async () => {
  const baseIds = new Set((ctx.baseList || []).map((c) => c.id));
  const now = await F17.listCoupons(ctx);
  for (const c of now.filter((x) => !baseIds.has(x.id))) out.deletedCoupons.push([c.id, (await F17.send('DELETE', base + '/api/admin/coupons/' + c.id, { headers: adminH })).status]);
  for (const uid of ctx.createdUserIds || []) out.deletedUsers.push((await F17.send('DELETE', base + '/api/admin/users/' + uid, { headers: adminH })).status);
  pm.variables.set('cleanup', JSON.stringify(out));
})();`;
const cleanupTest = `
const ctx = F17.getCtx();
const id = F17.caseData()._id;
const list = pm.response.json();
pm.test(id + ' cleanup: coupon list equals the pre-case snapshot (seeded coupons intact, no run-scoped coupon left)', () => pm.expect(F17.canon(list)).to.eql(F17.canon(ctx.baseList)));`;

function buildCollection() {
  const req = (name, method, url, o = {}) => ({ name, request: { method, header: o.header || [], url, body: o.body }, event: o.events });
  return {
    info: { name: "HW06 FR-17 POST /api/admin/coupons", description: "FR-17 reviewed suite: audited AI cases + student cases; per-case fixtures, list-diff verification and exact-ID cleanup. Every request carries X-Student-Id: 23120170.", schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json" },
    event: [
      { listen: "prerequest", script: { type: "text/javascript", exec: lines(`
const sid = pm.collectionVariables.get('studentId');
pm.request.headers.upsert({ key: 'X-Student-Id', value: sid });
if (!pm.collectionVariables.get('runId')) pm.collectionVariables.set('runId', String(Date.now()));
pm.variables.set('runId', pm.collectionVariables.get('runId'));
console.log('FR17_HEADER_EVIDENCE ' + pm.iterationData.get('_id') + ' ' + pm.request.method + ' ' + pm.request.url + ' X-Student-Id=' + sid);`) } },
      { listen: "test", script: { type: "text/javascript", exec: lines(`pm.test('X-Student-Id header is present', () => pm.expect(pm.request.headers.get('X-Student-Id')).to.eql('23120170'));`) } },
    ],
    variable: [{ key: "studentId", value: "23120170" }, { key: "helperUrl", value: "http://127.0.0.1:3100" }, { key: "adminToken", value: "" }, { key: "adminId", value: "" }, { key: "ctx", value: "" }, { key: "runId", value: "" }],
    item: [
      req("00 Harness — Admin Login", "POST", "{{baseUrl}}/api/login", { header: jsonHeader, body: bodyJson('{"email":"{{adminEmail}}","password":"{{adminPassword}}"}'), events: [script("prerequest", "pm.collectionVariables.set('ctx','');"), script("test", loginTest)] }),
      req("01 Setup — Case Fixtures (user, pre-created coupon, snapshot)", "GET", "{{baseUrl}}/api/coupons", { header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }], events: [script("prerequest", setupPre), script("test", setupTest)] }),
      req("02 Target — POST /api/admin/coupons", "POST", "{{baseUrl}}/api/admin/coupons", { header: jsonHeader, body: bodyJson("{}"), events: [script("prerequest", targetPre), script("test", targetTest)] }),
      req("03 Cleanup — Delete Created Coupons and Verify Snapshot", "GET", "{{baseUrl}}/api/coupons", { header: [{ key: "Authorization", value: "Bearer {{adminToken}}" }], events: [script("prerequest", cleanupPre), script("test", cleanupTest)] }),
    ],
  };
}

const audit = parseAudit();
const ai = JSON.parse(read(aiPath));
if (ai.length !== 59) throw new Error("Expected 59 AI cases");
const cases = [...ai.map((r) => buildAiCase(r, audit)), ...studentCases()];
if (new Set(cases.map((c) => c._id)).size !== cases.length) throw new Error("duplicate IDs");
write(reviewedPath, JSON.stringify(cases, null, 2));
write(collectionPath, JSON.stringify(buildCollection(), null, 2));
const normative = cases.filter((c) => c.oracle === "NORMATIVE").length;
write(path.join(caseDir, "reviewed-suite.md"), [
  "# FR-17 Reviewed Suite (executable inventory)", "",
  "Built by `api-tests/scripts/build-fr17-reviewed-suite.js` from the audited AI cases and the student cases. Human verdicts are copied from `audit.md`; `INVALID`/`INCOMPLETE` oracles (050, 058 and the other exploratory rows) run as capture-only.", "",
  `| Metric | Count |\n|---|---:|\n| AI-generated | ${ai.length} |\n| Student-added | ${cases.length - ai.length} |\n| Total executable | ${cases.length} |\n| Normative oracle | ${normative} |\n| Exploratory / INCOMPLETE oracle | ${cases.length - normative} |\n| Audit verdicts | ${JSON.stringify(audit.counts)} |`, "",
  "| ID | Source | Audit | Oracle | Steps | Auth |", "|---|---|---|---|---:|---|",
  ...cases.map((c) => `| ${c._id} | ${c.source} | ${c.audit} | ${c.oracle} | ${c.exec.steps.length} | ${c.exec.auth} |`),
].join("\n"));
console.log(JSON.stringify({ cases: cases.length, normative, audit: audit.counts }));
