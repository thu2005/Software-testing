# M1 Environment Baseline

## Student and SUT

| Field | Value |
|---|---|
| Student | Nguyễn Đoàn Xuân Thu |
| Student ID | `23120170` |
| Base URL | `http://127.0.0.1:3000` |
| SUT repository revision | `85af3ba875c88283615e22cb108f13e2fccaf0e9` |
| Test repository revision | `7328ff409946abb0fe5d94d16b5ddff1af7f2dcc` |
| Node.js | `v22.16.0` |
| npm | `10.9.2` |
| OS/shell | Windows / PowerShell |
| Time zone | Asia/Bangkok (ICT, UTC+7) |

## Working-tree caveat

The original SUT working tree was already dirty before M1. It includes a modified
`backend/database.sqlite`, modified frontend files, and an untracked `.gitignore`. These are treated as
user-owned changes and were not reset or overwritten. M1 execution uses the disposable copy documented
in `isolation-plan.md`.

## Tool status

| Tool | Status |
|---|---|
| Postman collection format | v2.1 skeleton created |
| Newman | `6.2.1`, installed only under ignored `.runtime/newman`; M1 smoke executed |
| Postman Desktop | Version/evidence not available from the command-line environment |
| Git | Available; revisions recorded without changing global safe-directory configuration |

## Runtime secrets

Collection/environment files contain placeholders only. Seed passwords and generated JWT values must
be supplied at runtime and must not be committed, logged, or copied into reports.

## M1 smoke summary

- Execution date: 04/12/2026 (ICT).
- Collection: `api-tests/collections/HW06-M1.postman_collection.json`.
- Environment export contains placeholders only; seed credentials were supplied at runtime.
- Newman: 8 requests, 19 assertions, 0 failed requests, 0 failed assertions.
- Raw JSON contains runtime secrets and was moved under ignored `.runtime/private-evidence/`.
- Submission-facing JSON is a sanitized projection; CLI output and the sanitized report passed a scan
  for the runtime password values and JWT prefix.

