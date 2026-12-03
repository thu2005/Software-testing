const fs = require("fs");
const path = require("path");

const [inputPath, outputPath] = process.argv.slice(2);
if (!inputPath || !outputPath) {
  console.error("Usage: node sanitize-newman-report.js <raw-newman.json> <sanitized.json>");
  process.exit(2);
}

const raw = JSON.parse(fs.readFileSync(inputPath, "utf8"));

function formatUrl(url) {
  if (typeof url === "string") return url;
  if (url && typeof url.raw === "string") return url.raw;
  const protocol = url?.protocol ? `${url.protocol}://` : "";
  const host = Array.isArray(url?.host) ? url.host.join(".") : "";
  const port = url?.port ? `:${url.port}` : "";
  const requestPath = Array.isArray(url?.path) ? `/${url.path.join("/")}` : "";
  return `${protocol}${host}${port}${requestPath}`;
}

function safeHeaders(headers = []) {
  const allowed = new Set(["x-student-id", "content-type"]);
  return headers
    .filter((header) => allowed.has(String(header.key).toLowerCase()))
    .map((header) => ({ key: header.key, value: header.value }));
}

const sanitized = {
  reportType: "Sanitized projection of a real Newman JSON reporter output",
  redaction: "Request/response bodies, tokens, credentials, cookies, and authorization headers omitted",
  collection: raw.collection?.info?.name,
  stats: raw.run?.stats,
  timings: raw.run?.timings,
  transfers: raw.run?.transfers,
  failures: (raw.run?.failures || []).map((failure) => ({
    source: failure.source?.name,
    errorName: failure.error?.name,
    errorMessage: failure.error?.message,
    test: failure.error?.test,
  })),
  executions: (raw.run?.executions || []).map((execution) => ({
    item: execution.item?.name,
    request: {
      method: execution.request?.method,
      url: formatUrl(execution.request?.url),
      headers: safeHeaders(execution.request?.header),
    },
    response: {
      status: execution.response?.status,
      code: execution.response?.code,
      responseTimeMs: execution.response?.responseTime,
      responseSizeBytes: execution.response?.responseSize,
    },
    assertions: (execution.assertions || []).map((assertion) => ({
      assertion: assertion.assertion,
      skipped: Boolean(assertion.skipped),
      error: assertion.error
        ? { name: assertion.error.name, message: assertion.error.message }
        : null,
    })),
  })),
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(sanitized, null, 2)}\n`, "utf8");
console.log(`Sanitized Newman report written: ${outputPath}`);
