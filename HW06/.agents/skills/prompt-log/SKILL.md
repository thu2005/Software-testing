---
name: prompt-log
description: Auto-append every AI interaction used for HW06 to reports/prompt-log.md as a complete, verbatim, chronological record. Use after each HW06 prompt/response, including rejected output. This raw log complements, but does not replace, the reviewed ai-audit-log.
---

# Prompt Log

Maintain `reports/prompt-log.md` as the raw evidence trail for HW06. Record the
real prompt and response exactly as they appeared; never invent, translate,
paraphrase, or reconstruct missing text.

Student identity used by this homework:

- Name: Nguyễn Đoàn Xuân Thu
- Student ID: 23120170

## Scope

Record every AI interaction in a real HW06 work session, including specification
analysis, test generation, review, rejected output, Postman/Newman scripts, bug
triage, CI/CD configuration, generator pseudocode, clarifying questions, and the
AI critique. Do not filter an interaction merely because its output was unused.

An explicitly excluded repository-maintenance session is outside this scope.
For example, if the student says the current session represents human setup and
must not be logged as homework AI use, honor that instruction and create no log
entry for it.

`prompt-log` and `ai-audit-log` have separate jobs:

| File | Purpose |
|---|---|
| `reports/prompt-log.md` | Verbatim chronological prompt and output |
| `reports/ai-audit-report.md` | Reviewed material interaction with verdict, reasoning, and student correction |

An interaction that materially affects a deliverable normally appears in both.
Trivial exchanges still appear in `prompt-log`, but need not receive a separate
reviewed audit entry.

## Entry format

````markdown
# Prompt Log

## [<N>] <tool> — <H:MM AM/PM DD/MM/YYYY>

**Task / artifact:** <short description>

**Prompt:**

```text
<verbatim prompt>
```

**Output:**

```text
<verbatim output>
```

---
````

## Procedure

1. Open `reports/prompt-log.md`; create the title if the file does not exist.
2. Find the greatest real entry number and use the next number. Do not count
   example text inside quoted prompts as entries.
3. Record the exact AI product name and the actual ICT timestamp
   (`Asia/Bangkok`, UTC+7).
4. Paste the prompt and visible response verbatim from the tool that produced
   them. For this student's work, use the actual OpenAI/Codex conversation or
   export as the source; do not assume a different product or transcript layout.
5. If part of the response is unavailable, write `[output unavailable]`; do
   not fill the gap from memory.
6. Reference large generated files by path only when the visible AI response
   itself referenced the file. Do not pretend file contents were chat output.

## Guardrails

- Never claim a conversation came from a particular AI product unless the
  source identifies that product.
- Never fabricate timestamps, prompts, responses, tool calls, or human review.
- Never record hidden reasoning; only record content visible to the student.
- Keep original language, typos, and formatting in Prompt and Output.
- Do not automatically commit, push, create issues, or rewrite Git history.
- If the student explicitly excludes the current maintenance session from the
  assignment record, do not log that session. This exception does not disable
  logging for later sessions that actually produce HW06 deliverables.
