---
name: ai-audit-log
description: Maintain the mandatory HW06 AI Audit Report for AI interactions that affect a deliverable. Record the real tool, timestamp, verbatim prompt/output, and the student's VALID, INVALID, or INCOMPLETE review with corrections. Use alongside prompt-log.
---

# AI Audit Log

Maintain `reports/ai-audit-report.md`, the mandatory HW06 appendix. This file
documents the student's human review of AI-assisted work; it is not a place to
invent a polished transcript after the fact.

Known student information:

- Họ tên: Nguyễn Đoàn Xuân Thu
- MSSV: 23120170

Use natural Vietnamese for student-authored fields. Preserve `Full prompt` and
`AI Output` verbatim in their original language.

## When to use

Add one entry for each AI interaction that produces or materially changes an
HW06 artifact or testing decision, such as:

- extracting the contract for one selected API;
- generating domain, security, schema, or state-transition cases;
- reviewing or correcting generated test cases;
- producing Postman scripts, Newman data, or CI/CD configuration;
- diagnosing a genuine SUT bug or drafting a bug report;
- designing generator pseudocode or writing the 200–300 word AI critique.

Do not add an audit entry for a trivial exchange with no retained result. The
raw `prompt-log` may contain more entries than this reviewed appendix.

## Required human review

Use exactly one verdict:

- `VALID`: correct against the written specification and verified SUT context.
- `INVALID`: contains a wrong assumption, expected result, requirement mapping,
  or factual claim.
- `INCOMPLETE`: directionally useful but missing preconditions, assertions,
  cleanup, traceability, or executable detail.

Before choosing a verdict, check at least:

- the exact endpoint, method, auth rule, parameters, and response contract;
- the real SEC-01–SEC-07 definitions in the EShop requirements;
- separation of expected specification behavior from observed SUT behavior;
- setup/cleanup and isolation for stateful or destructive tests;
- `X-Student-Id: 23120170` on every executed request;
- whether claimed results are supported by real Postman/Newman evidence.

The AI must not assign its own final verdict. `Reasoning` and `Student Fix`
represent Nguyễn Đoàn Xuân Thu's review and must be written only after the
student has checked the output.

## Procedure

1. Ensure the report identifies Nguyễn Đoàn Xuân Thu, MSSV 23120170. Ask for
   unknown fields such as class, date, or actual tools; never invent them.
2. Locate the next `## Entry #<N>` number without renumbering existing entries.
3. Copy the actual tool name (for example, `OpenAI Codex` when that is the tool
   used), ICT timestamp, prompt, and visible AI output from the same source used
   by `prompt-log`. Do not assume another vendor's transcript format.
4. Review the output against the SUT specification, requirements, executable
   collection, and real evidence.
5. Write the verdict, concrete reasoning, and exact correction or rejection.
6. Recount verdicts and update the report's accuracy summary.
7. When requested, use the audited entries as evidence for the mandatory
   200–300 word critique; cite specific entry numbers.

## Entry format

````markdown
## Entry #<N>

### (1) Prompt + Tool

| Field | Content |
|---|---|
| **Tool** | <actual product name> |
| **Timestamp** | <H:MM AM/PM DD/MM/YYYY, ICT> |
| **Artifact type** | <API, pipeline stage, and file/output> |

**Full prompt:**

```text
<verbatim prompt>
```

### (2) AI Output

```text
<verbatim visible output>
```

### (3) Verdict

**`<VALID|INVALID|INCOMPLETE>`**

### (4) Reasoning

<nhận xét cụ thể của sinh viên, đối chiếu nguồn nào>

### (5) Student Fix

<đã sửa, bổ sung hoặc loại bỏ điều gì>

---
````

## Guardrails

- Never fabricate an AI interaction, tool name, timestamp, output, execution
  result, or student judgment.
- Never substitute a summary for the verbatim prompt or output.
- Never treat a passing HTTP status alone as proof; validate body, schema,
  security rule, and state where applicable.
- Do not record hidden model reasoning.
- Do not automatically commit, push, or create a GitHub issue.
- Honor an explicit instruction not to log a maintenance session. This does not
  disable the mandatory audit for later sessions that produce HW06 work.
