// FR-17 Postman engine (inlined into collection scripts by build-fr17-reviewed-suite.js).
// Oracles: README FR-12/FR-17/SEC-02..05 + API spec 6.4. Success/error status and bodies are unspecified,
// so success = non-error response + persistence verified through admin GET /api/coupons.
const F17 = (() => {
  const SID = "23120170";
  const baseUrl = () => pm.environment.get("baseUrl");
  const helperUrl = () => pm.collectionVariables.get("helperUrl");
  const getCtx = () => JSON.parse(pm.collectionVariables.get("ctx") || "{}");
  const setCtx = (c) => pm.collectionVariables.set("ctx", JSON.stringify(c));
  const caseData = () => pm.iterationData.toObject();
  const parse = (t) => { try { return JSON.parse(t); } catch (e) { return undefined; } };
  const ok2xx = (s) => s >= 200 && s < 300;
  const bearer = (t) => ({ Authorization: `Bearer ${t}` });

  const send = (method, url, { headers = {}, json, raw } = {}) =>
    new Promise((resolve) => {
      const header = { "X-Student-Id": SID, ...headers };
      const opts = { url, method, header };
      if (json !== undefined) { header["Content-Type"] = "application/json"; opts.body = { mode: "raw", raw: JSON.stringify(json) }; }
      else if (raw !== undefined) { header["Content-Type"] = "application/json"; opts.body = { mode: "raw", raw }; }
      pm.sendRequest(opts, (err, res) => {
        if (err) return resolve({ status: 0, error: String(err), contentType: "", text: "" });
        resolve({ status: res.code, contentType: res.headers.get("Content-Type") || "", text: res.text() });
      });
    });

  const resolveText = (s, ctx) =>
    s.replace(/\{\{pad300\}\}/g, "x".repeat(300)).replace(/\{\{code:([a-z0-9]+)\}\}/g, (m, k) => ctx.code + "_" + k).replace(/\{\{code\}\}/g, ctx.code);
  const bodyText = (step, ctx) => (typeof step.rawBody === "string" ? step.rawBody : resolveText(JSON.stringify(step.body), ctx));

  const listCoupons = async (ctx) => {
    const r = await send("GET", baseUrl() + "/api/coupons", { headers: bearer(ctx.admin.token) });
    const rows = parse(r.text);
    return Array.isArray(rows) ? rows : [];
  };
  const canon = (rows) => JSON.stringify(rows.slice().sort((a, b) => a.id - b.id));
  const tables = async () => parse((await send("POST", helperUrl() + "/tables", { json: {} })).text);

  const tokenFor = async (step, caseCfg, ctx) => {
    const mode = step.auth || caseCfg.auth || "admin";
    if (mode === "none") return null;
    if (mode === "admin") return ctx.admin.token;
    if (mode === "user") return ctx.user.token;
    if (mode === "malformed") return "not.a.valid-jwt";
    const f = await send("POST", helperUrl() + "/forge", { json: { kind: mode, id: ctx.admin.id, role: "admin" } });
    return (parse(f.text) || {}).token;
  };

  const sameDate = (stored, submitted) => typeof stored === "string" && typeof submitted === "string" && stored.slice(0, 10) === submitted.slice(0, 10);

  // Evaluates one create attempt. before = { list: [...], tables }.
  const evaluate = async (prefix, step, resp, ctx, before) => {
    const submitted = parse(bodyText(step, ctx));
    const after = await listCoupons(ctx);
    const beforeIds = new Set(before.list.map((c) => c.id));
    const added = after.filter((c) => !beforeIds.has(c.id));
    const existingUnchanged = canon(after.filter((c) => beforeIds.has(c.id))) === canon(before.list);
    const bodyObj = parse(resp.text);
    const row = added[0];
    const rec = {
      label: step.label || "", expect: step.expect, status: resp.status, contentType: resp.contentType,
      bodyKeys: bodyObj && typeof bodyObj === "object" ? Object.keys(bodyObj) : null,
      returnedId: bodyObj && bodyObj.id !== undefined ? bodyObj.id : null,
      added: added.length, stored: row ? { code: row.code, type: row.type, discount_value: row.discount_value, min_order_amount: row.min_order_amount, expired_at: row.expired_at, max_uses_per_user: row.max_uses_per_user, is_active: row.is_active } : null,
    };
    pm.test(`${prefix}: response received`, () => pm.expect(resp.status, resp.error).to.be.a("number").and.above(0));
    if (step.expect === "success") {
      pm.test(`${prefix}: create accepted with 2xx`, () => pm.expect(ok2xx(resp.status), `status ${resp.status}`).to.be.true);
      pm.test(`${prefix}: exactly one new coupon is listed by GET /api/coupons`, () => pm.expect(added.length).to.eql(1));
      pm.test(`${prefix}: listed coupon keeps every submitted value`, () => {
        pm.expect(row, "new coupon row").to.be.an("object");
        pm.expect(row.code).to.eql(submitted.code);
        pm.expect(row.type).to.eql(submitted.type);
        pm.expect(row.discount_value).to.eql(submitted.discount_value);
        pm.expect(row.min_order_amount).to.eql(submitted.min_order_amount);
        pm.expect(row.max_uses_per_user).to.eql(submitted.max_uses_per_user);
        pm.expect(sameDate(row.expired_at, submitted.expired_at), `expired_at ${row.expired_at} vs ${submitted.expired_at}`).to.be.true;
      });
      pm.test(`${prefix}: existing coupons are unchanged`, () => pm.expect(existingUnchanged).to.be.true);
    } else if (step.expect === "reject") {
      pm.test(`${prefix}: rejected with non-2xx status`, () => pm.expect(ok2xx(resp.status), `status ${resp.status}`).to.be.false);
      pm.test(`${prefix}: no coupon was added`, () => pm.expect(added.length, JSON.stringify(rec.stored)).to.eql(0));
      pm.test(`${prefix}: coupon list is unchanged by the rejected create`, () => pm.expect(existingUnchanged && added.length === 0).to.be.true);
    } else if (step.verbatim) {
      pm.test(`${prefix}: stored code equals the submitted string when accepted`, () => { if (row) pm.expect(row.code).to.eql(submitted.code); });
      pm.test(`${prefix}: existing coupons are unchanged`, () => pm.expect(existingUnchanged).to.be.true);
    }
    if (step.tablesIntact) {
      const t = await tables();
      pm.test(`${prefix}: coupons/coupon_usage/users tables intact (SEC-05)`, () => {
        pm.expect(t.tablesPresent).to.eql(3);
        pm.expect(t.users).to.eql(before.tables.users);
        pm.expect(t.coupon_usage).to.eql(before.tables.coupon_usage);
        pm.expect(t.coupons).to.be.at.least(before.tables.coupons);
      });
    }
    return rec;
  };

  return { SID, baseUrl, helperUrl, getCtx, setCtx, caseData, send, parse, ok2xx, bearer, resolveText, bodyText, listCoupons, canon, tables, tokenFor, evaluate };
})();
