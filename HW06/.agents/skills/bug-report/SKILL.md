---
name: bug-report
description: Draft and verify an HW06 API bug report from real Postman/Newman evidence, then prepare the matching GitHub Issue content. Use only for a reproducible SUT defect, not a broken test, environment failure, or undocumented assumption.
---

# HW06 API Bug Report

Create one traceable Markdown report per genuine defect discovered by the HW06
API suite. The assignment also requires a matching GitHub Issue with a
screenshot, but issue creation is an external action and requires the student's
explicit approval.

Student: Nguyễn Đoàn Xuân Thu — 23120170.

## Triage before reporting

Do not report a bug until all of these are true:

1. The expected result follows from `api_specification.md`, the EShop
   requirements, or an explicit security/state rule.
2. The request includes `X-Student-Id: 23120170` and the correct auth context.
3. Setup data and state are known; dependent requests did not silently fail.
4. The failure reproduces in Postman/Newman and is not caused by a stale token,
   wrong environment, unavailable backend, reused destructive test data, or a
   faulty assertion.
5. Evidence comes from the actual run and has not been generated or staged.

Keep specification expectation and observed behavior separate. An undocumented
validation rule is not automatically a defect; explain the requirement source.

## ID and severity

- ID: `BUG-<FR>-<NNN>`, for example `BUG-FR14-001`.
- Use the next unused number for that FR after checking `bug-reports/`.
- Security or authorization bypass, credential/plaintext exposure, IDOR, data
  corruption, or an invalid state transition is normally `Critical` or `Major`.
- A localized validation/schema mismatch is normally `Major` or `Minor`, based
  on impact. Keep severity and priority consistent across report and issue.

## Evidence to collect

- selected API and test-case ID;
- exact method, URL, headers with secrets redacted, request body, precondition,
  and cleanup condition;
- expected status/body/schema and the requirement that establishes them;
- actual status, headers, and response body from Postman/Newman;
- Newman output or HTML-report reference;
- a readable, genuine screenshot for this defect;
- reproduction count and environment details.

Never fabricate a screenshot, run output, hostname, timestamp, commit, or issue
URL. Never include JWTs, passwords, reset tokens, cookies, or other secrets.

## Markdown report

Write `bug-reports/<BUG-ID>.md` using an existing repository template when
available. Otherwise use:

````markdown
# <BUG-ID>: <concise title>

## Found by Test Case
<TC ID, FR, method, endpoint>

## Requirement liên quan
<exact requirement/specification reference>

## Severity / Priority
<Critical|Major|Minor|Trivial> / <P0|P1|P2|P3>

## Environment
<SUT base URL, tool/version, collection/environment, date>

## Preconditions
<account role, resource state, fixture identifiers>

## Steps to reproduce
1. ...

## Expected result
<status, schema, security/state rule>

## Actual result
<observed status and redacted response>

## Evidence
![<BUG-ID>](screenshots/<BUG-ID>.png)

<Newman report/output path and relevant excerpt>
````

Write explanatory prose in natural Vietnamese while preserving endpoint names,
IDs, HTTP values, and fixed template headings.

## GitHub Issue handoff

Prepare an issue title, body, labels, and screenshot path from the Markdown
report. Before creating the issue, show the proposed payload to the student and
obtain explicit approval. After creation, record the real issue URL in the bug
report, main report, README summary, and test-case traceability field.

Do not commit, push, create an issue, or alter remote state unless the current
student request explicitly authorizes that exact action.
