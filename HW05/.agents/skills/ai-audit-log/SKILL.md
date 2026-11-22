---
name: ai-audit-log
description: Auto-append an entry to reports/ai-audit-report.md every time an AI tool (this agent included) produces an artifact used in the HW05 deliverables — a generated JMeter test plan, a workload-model choice, a CSV data model, an extractor/assertion repair, an analysis of the raw .jtl logs, a bug triage, the continuous-testing proposal, etc. Use immediately after finishing any AI-assisted sub-task for HW05, not just at the end of the session. Required by HW05 §9 (AI Audit Report) and the course's "AI-First + mandatory audit log" policy. Runs alongside — not instead of — the prompt-log skill, which keeps the separate unfiltered reports/prompt-log.md the TA also requires.
---

# AI Audit Log

**Language: every file this skill writes (`reports/ai-audit-report.md`,
`reports/ai-critique.md`) must be natural, fluent Vietnamese prose for the
parts that are the student's own writing — Reasoning, Student Fix, the
Conclusion section, everything. Only keep technical jargon in English: tool
names (Claude, ChatGPT), field labels that are part of the fixed template
(`Tool`, `Timestamp`, `Verdict`, `VALID`/`INVALID`/`INCOMPLETE`), code
identifiers, and IA/ISTQB terms with no natural Vietnamese equivalent.**

**Hard exception — Full prompt and AI Output stay 100% verbatim, in
whatever language they actually occurred in.** This overrides the Vietnamese
rule above: never translate, paraphrase, "clean up," or shorten either field
to make them read more naturally or more Vietnamese. If the real prompt was
typed in English, log it in English. If the AI answered in English, log that
in English too — copy-paste exact, byte for byte, including typos and
awkward phrasing. The only trim allowed is dropping obviously repeated
boilerplate from a very long output (per step 3 below), never a rewrite for
tone, language, or length. The audit is worthless as evidence if these two
fields don't match what actually happened.**

Keeps `reports/ai-audit-report.md` a reviewed, entry-by-entry record of the AI
interactions that produced artifacts or material decisions for HW05, in the
exact format the course already uses. If the file or `[AI-02]` header does not
exist yet, initialize it from the provided course template when available;
do not claim that a template already ships inside HW05. This is a
**mandatory appendix** — missing it is a 0 for the whole homework — so append
as you go, never reconstruct it from memory at the end.

## Relationship to `prompt-log`

Two separate files, both required (per the TA's instruction, on top of what
HW05 §9 already asks for):

- `reports/prompt-log.md` (the `prompt-log` skill) — **every** AI interaction,
  unfiltered, no review fields, just Tool/Timestamp/Prompt/Output.
- `reports/ai-audit-report.md` (this skill) — the HW05 §9 appendix: the same
  four fields **plus** the reviewed fields (Verdict/Reasoning/Student Fix)
  that turn a raw interaction into evidence of human review. Log only
  interactions that produced an artifact, a substantial AI-generated output,
  or a material judgment call.

When an interaction is the kind this skill logs (see "When to run this"
below), run **both** skills for it — `prompt-log` first (or in either order,
they don't depend on each other), then this one. Don't let this skill's
entry substitute for the `prompt-log` entry or vice versa; they're different
files with different jobs.

## When to run this

Run it right after any of these produce something that ends up in a
deliverable:
- any single stage of designing a test plan (map the workflow to samplers,
  choose the workload model, model the CSV data, wire extractors/assertions,
  generate the `.jmx`, review and fix) — §6 explicitly forbids a single
  generic prompt and requires the AI to be driven step by step, so each stage
  is its own entry, never one lumped "generated the three plans" entry
- an AI-chosen parameter (think-time, ramp-up, thread/VU count) and its
  justification — §6 Task 1 asks the AI to help choose these
- an AI-generated `.jmx`, CSV data file, or run script
- an AI-proposed fix for a failing extractor, assertion, or lockout collision
- **Task 2**: the AI's analysis of the raw `.jtl` logs, its proposed
  thresholds, and its proposed optimizations — each is its own entry, and the
  Verdict/Reasoning fields are where the misinterpretation hunt is recorded
- **Task 3**: the AI's draft of the continuous performance-testing proposal
- an AI-drafted bug report
- any other AI prompt whose output you kept, edited, or rejected

Do **not** log every trivial exchange. A small clarification, status question,
or factual question with no retained output provides no meaningful basis for
Verdict or Student Fix and belongs only in `prompt-log`. If several small
exchanges collectively change one artifact, audit the resulting artifact once
and reference the relevant prompt-log entry range.

## Steps

1. **Ensure the header block exists.** Open `reports/ai-audit-report.md`. It
   must follow the official `[AI-02]` template (§1 Student Info → §2
   Instructions → §3 Audit Table/Entries → §4 Summary of AI Accuracy → §5
   Conclusion → §6 Mandatory Disclosure → Signature). If the `## 1. Thông tin
   Sinh viên` table at the top has empty values, stop and ask the student for:
   Họ tên, MSSV, Lớp/Khoá, ngày làm bài, danh sách công cụ AI đã dùng. Never
   invent these. Known values for this student: Họ tên = Nguyễn Đoàn Xuân Thu, MSSV =
   23120170 — pre-fill those two, still ask for the rest if missing.

2. **Find the next entry number.** Grep the file for `## Entry #` and take
   `max(N) + 1`. If the file has no entries yet, start at `#1`.

3. **Collect the fields** for the new entry — ask the invoking context (or the
   student) for anything you don't already have:
   - **Tool** — exact product name, e.g. `Claude (Sonnet 5, Claude Code)`.
   - **Timestamp** — real wall-clock time, `H:MM AM/PM DD/MM/YYYY`.
   - **Artifact type** — one line naming the scenario and the design stage,
     e.g. `Load stage 2 (Workload model) — threads/ramp-up/think-time đề xuất`
     or `Stress stage 5 (Generate) — 23127300_Stress_20260813.jmx + accounts.csv`
     or `Task 2 — phân tích .jtl của Spike, đề xuất ngưỡng p95`.
   - **Full prompt** — the verbatim prompt text, byte for byte, in whatever
     language it was actually written in. Never paraphrase, translate, or
     fix typos; copy exactly what was sent.
   - **AI output** — the verbatim output, byte for byte, in whatever language
     it actually came back in. Default to pasting the entire thing as-is,
     including its original formatting. The *only* allowed trim: if the same
     boilerplate block (e.g. an identical disclaimer) repeats many times
     back-to-back, you may collapse the repeats — never trim anything that
     differs, and never summarize/rewrite/shorten substance for readability.
     When in doubt, paste more, not less — the grader compares this raw text
     against the verdict/reasoning.
   - **Verdict** — one of `VALID`, `INVALID`, `INCOMPLETE` (matches the
     official `[AI-02]` template — do not use other labels). This must
     reflect an actual human judgment, not a rubber stamp — see Human Review
     below.
   - **Reasoning** — why that verdict, in the student's own analytical voice.
   - **Student fix** — what was changed, added, or rejected as a result. If
     nothing needed fixing, say so explicitly (`Không cần chỉnh sửa`).

4. **Append** using this exact template (matches the existing HW02 entries):

   ```markdown
   ## Entry #<N>

   ### (1) Prompt + Tool

   | Field             | Content         |
   | ----------------- | --------------- |
   | **Tool**          | <tool>          |
   | **Timestamp**     | <timestamp>     |
   | **Artifact type** | <artifact type> |

   **Full prompt:**

   ```
   <verbatim prompt>
   ```

   ### (2) AI Output

   ```
   <verbatim / lightly-trimmed output>
   ```

   ### (3) Verdict

   **`<VALID|INVALID|INCOMPLETE>`**

   ### (4) Reasoning

   <why>

   ### (5) Student Fix

   <what changed, or "Không cần chỉnh sửa">

   ---
   ```

5. **Human review, not rubber-stamping.** HW05 explicitly requires that "every
   result produced by the AI must be carefully reviewed by you" and that
   submitting raw AI output without review is unacceptable. Before writing
   `VALID`, actually check the output against the SUT and against the
   performance-testing technique taught in class. For HW05 the checks that
   most often flip a verdict are: is the ramp-up/think-time realistic or was
   it copied from a generic template; does the thread count actually reach the
   pressure the scenario name claims; do the assertions look past the HTTP
   status into the body; does the plan survive the 3-fail login lockout; and
   for Task 2, does every number the AI quotes actually appear in the `.jtl`.
   If you (the agent) generated the artifact yourself in this same session,
   still write a genuine critique — do not default to `VALID` just because you
   produced it.

5a. **Keep §4 (Summary of AI Accuracy) in sync.** After appending an entry,
    recount every `### (3) Verdict` in the file and update the `## 4. Tổng hợp
    độ chính xác của AI` table (total audited, VALID/INVALID/INCOMPLETE counts
    and percentages). Do this every time — it is a required section of the
    `[AI-02]` template, not a one-time fill-in.

6. **Feed the AI Critique.** After the session (or when the student asks),
   review all logged entries and help draft `reports/ai-critique.md`: a
   200–300 word paragraph covering where the AI was wrong/biased/incomplete,
   why it missed the issue, and what principle was learned. Ground every claim
   in a specific entry number from the audit log — don't write generic AI
   commentary not backed by a logged interaction.

7. **Commit with the corresponding homework step.** Stage the audit file with
   the artifact it reviews so the history shows AI output and human review
   together. Do not create a separate commit, push, or amend history unless the
   student explicitly asks. Stage only files from that step, for example:
   ```powershell
   git add reports/ai-audit-report.md perf/plans/jmeter/<plan>.jmx
   git diff --cached --check
   ```

## Guardrails

- If the student says "I didn't use AI for this part," write that fact
  instead of fabricating an entry — the assignment explicitly allows and
  requires declaring non-use.
- Never delete or renumber existing entries; the log is append-only.
- Keep prompts and outputs verbatim. A paraphrased log is not an audit trail
  and will likely be rejected by the grader.
