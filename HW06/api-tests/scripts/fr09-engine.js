// FR-09 Postman engine. The builder inlines this file into the collection scripts (it is not a Node module).
// Oracles come from README FR-09 C1-C5 + API spec 5.1; the SUT source is never used as an oracle.
const F9 = (() => {
  const SID = "23120170";
  const SEEDED = {
    SAVE10: { type: "percent", value: 10, min: 300000, max: 1 },
    BIGBUY: { type: "fixed", value: 50000, min: 500000, max: 1 },
    VIP100: { type: "fixed", value: 100000, min: 300000, max: 2 },
    EXPIRED: { type: "percent", value: 20, min: 100000, max: 1 },
  };
  const baseUrl = () => pm.environment.get("baseUrl");
  const helperUrl = () => pm.collectionVariables.get("helperUrl");
  const getCtx = () => JSON.parse(pm.collectionVariables.get("ctx") || "{}");
  const setCtx = (ctx) => pm.collectionVariables.set("ctx", JSON.stringify(ctx));
  const caseData = () => pm.iterationData.toObject();

  const send = (method, url, { headers = {}, json, raw } = {}) =>
    new Promise((resolve) => {
      const header = { "X-Student-Id": SID, ...headers };
      const opts = { url, method, header };
      if (json !== undefined) {
        header["Content-Type"] = "application/json";
        opts.body = { mode: "raw", raw: JSON.stringify(json) };
      } else if (raw !== undefined) {
        header["Content-Type"] = "application/json";
        opts.body = { mode: "raw", raw };
      }
      pm.sendRequest(opts, (err, res) => {
        if (err) return resolve({ status: 0, error: String(err), contentType: "", text: "" });
        resolve({ status: res.code, contentType: res.headers.get("Content-Type") || "", text: res.text() });
      });
    });
  const parse = (text) => { try { return JSON.parse(text); } catch (e) { return undefined; } };
  const ok2xx = (status) => status >= 200 && status < 300;
  const bearer = (token) => ({ Authorization: `Bearer ${token}` });

  const fmtDate = (offsetDays) => {
    const d = new Date(Date.now() + offsetDays * 86400000 + 7 * 3600000); // ICT calendar date
    return d.toISOString().slice(0, 10);
  };
  const expiryFor = (kind) => ({ future: "2099-12-31", yesterday: fmtDate(-1), tomorrow: fmtDate(1), today: fmtDate(0) })[kind];

  const def = (ctx, code) => ctx.couponDefs[code] || SEEDED[code];
  const expectedAmounts = (ctx, code, total) => {
    const d = def(ctx, code);
    if (!d || typeof total !== "number") return null;
    const discount = d.type === "percent" ? (total * d.value) / 100 : d.value;
    return { discount, final: total - discount };
  };
  const near = (a, b) => typeof a === "number" && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));

  const resolveText = (text, ctx) =>
    text
      .replace(/\{\{runId\}\}/g, ctx.runId)
      .replace(/\{\{fx:([a-z0-9_]+)\}\}/g, (m, key) => ctx.fxCodes[key]);
  const resolveBody = (body, ctx) => {
    let s = JSON.stringify(body);
    s = s
      .replace(/"\{\{testUserIdStr\}\}"/g, JSON.stringify(String(ctx.testUser.id)))
      .replace(/"\{\{testUserId\}\}"/g, String(ctx.testUser.id))
      .replace(/"\{\{otherUserId\}\}"/g, ctx.otherUser ? String(ctx.otherUser.id) : "null")
      .replace(/"\{\{adminUserId\}\}"/g, String(ctx.admin.id));
    return resolveText(s, ctx);
  };
  const bodyText = (step, ctx) => {
    if (step.noBody) return "";
    if (typeof step.rawBody === "string") return step.rawBody;
    return resolveBody(step.body, ctx);
  };

  const tokenFor = async (step, caseCfg, ctx) => {
    const mode = step.auth || caseCfg.auth || "user";
    const who = step.as === "other" ? ctx.otherUser : ctx.testUser;
    if (mode === "none") return null;
    if (mode === "admin") return ctx.admin.token;
    if (mode === "user") return who.token;
    if (mode === "malformed") return "not.a.valid-jwt";
    const forged = await send("POST", `${helperUrl()}/forge`, { json: { kind: mode, id: who.id, role: "user" } });
    return (parse(forged.text) || {}).token;
  };

  const userOf = (step, ctx) => (step.as === "other" ? ctx.otherUser : ctx.testUser);
  const codeOf = (step, ctx) => {
    if (typeof step.rawBody === "string" || step.noBody) return null;
    const c = step.body && step.body.code;
    return typeof c === "string" ? resolveText(c, ctx) : null;
  };
  const usageCount = async (ctx, user, code) => {
    const id = ctx.couponIds[code];
    if (!id || !user) return null;
    const r = await send("POST", `${helperUrl()}/usage-count`, { json: { coupon_id: id, user_id: user.id } });
    return (parse(r.text) || {}).count;
  };
  const tables = async () => parse((await send("POST", `${helperUrl()}/tables`, { json: {} })).text);

  // Evaluate one response against its step oracle; returns the evidence record for that step.
  const evaluate = (prefix, step, resp, ctx, before) => {
    const code = before.code;
    const bodyObj = parse(resp.text);
    const hasDiscountFields = bodyObj && typeof bodyObj === "object" && ("discount_amount" in bodyObj || "final_amount" in bodyObj);
    const textLeaksFields = !bodyObj && /discount_amount|final_amount/.test(resp.text || "");
    const total = step.body && typeof step.body.total_amount === "number" ? step.body.total_amount : undefined;
    const exp = code ? expectedAmounts(ctx, code, total) : null;
    let expect = step.expect;
    let expectReason = "";
    if (expect === "by-usage") {
      const d = def(ctx, code);
      expect = before.usage < d.max ? "success" : "reject";
      expectReason = `usage before=${before.usage}, max=${d.max}`;
    }
    const rec = {
      label: step.label || "",
      expect: step.expect,
      resolvedExpect: expect,
      expectReason,
      status: resp.status,
      contentType: resp.contentType,
      bodyKeys: bodyObj && typeof bodyObj === "object" ? Object.keys(bodyObj) : null,
      discountType: bodyObj ? typeof bodyObj.discount_amount : null,
      finalType: bodyObj ? typeof bodyObj.final_amount : null,
      discount: bodyObj ? bodyObj.discount_amount : null,
      final: bodyObj ? bodyObj.final_amount : null,
      oracleDiscount: exp ? exp.discount : null,
      oracleFinal: exp ? exp.final : null,
      usageBefore: before.usage,
    };
    pm.test(`${prefix}: response received`, () => pm.expect(resp.status, resp.error).to.be.a("number").and.above(0));
    if (expect === "success" || expect === "success-shape") {
      pm.test(`${prefix}: success status is 2xx`, () => pm.expect(ok2xx(resp.status), `status ${resp.status}`).to.be.true);
      pm.test(`${prefix}: body has numeric discount_amount and final_amount`, () => {
        pm.expect(bodyObj, "JSON object body").to.be.an("object");
        pm.expect(bodyObj.discount_amount, "discount_amount").to.be.a("number");
        pm.expect(bodyObj.final_amount, "final_amount").to.be.a("number");
      });
      if (step.schema) pm.test(`${prefix}: Content-Type is JSON`, () => pm.expect(resp.contentType).to.include("application/json"));
      if (expect === "success") {
        pm.test(`${prefix}: discount_amount matches documented formula`, () => {
          pm.expect(exp, "oracle available").to.not.equal(null);
          pm.expect(near(bodyObj && bodyObj.discount_amount, exp.discount), `got ${bodyObj && bodyObj.discount_amount}, expected ${exp.discount}`).to.be.true;
        });
        pm.test(`${prefix}: final_amount = total_amount - discount_amount`, () => {
          pm.expect(near(bodyObj && bodyObj.final_amount, exp.final), `got ${bodyObj && bodyObj.final_amount}, expected ${exp.final}`).to.be.true;
        });
      }
    } else if (expect === "reject") {
      pm.test(`${prefix}: rejected with non-2xx status`, () => pm.expect(ok2xx(resp.status), `status ${resp.status}`).to.be.false);
      pm.test(`${prefix}: no documented discount result is returned`, () => pm.expect(hasDiscountFields || textLeaksFields).to.be.false);
    }
    return rec;
  };

  const record = async (rec) => send("POST", `${helperUrl()}/record`, { json: rec });

  return { SID, SEEDED, baseUrl, helperUrl, getCtx, setCtx, caseData, send, parse, ok2xx, bearer, expiryFor, def, expectedAmounts, resolveText, resolveBody, bodyText, tokenFor, userOf, codeOf, usageCount, tables, evaluate, record };
})();
