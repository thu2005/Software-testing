---
name: prompt-log
description: Auto-append every AI interaction used for HW05 — no exceptions, no selection — to reports/prompt-log.md as a raw, verbatim, chronological record. Use immediately after any AI prompt/response that happened during HW05 work, even trivial or rejected ones. This is separate from ai-audit-log — prompt-log is the complete unfiltered record; ai-audit-log is the smaller reviewed appendix required by HW05 §9. Per the TA's instruction, both files must be maintained together.
---

# Prompt Log

Keeps `reports/prompt-log.md` a **complete, unfiltered, chronological** record
of every AI interaction during HW05 — every prompt sent and every output
received, in the order they happened. No selection, no judgment call about
whether an interaction "matters enough" to log — if it happened, it goes in.

This is distinct from the `ai-audit-log` skill:

| | `prompt-log` (this skill) | `ai-audit-log` |
|---|---|---|
| Scope | every interaction, unfiltered | only interactions that produced a kept/edited/rejected artifact or a material judgment call |
| Fields | Tool, Timestamp, Prompt, Output | same four fields **plus** Verdict, Reasoning, Student Fix |
| Purpose | raw ground-truth trail | the reviewed appendix HW05 §9 requires, with human judgment attached |

Both files are required — run **both** skills for the same interaction when
it's the kind of interaction `ai-audit-log` also covers (an artifact that
went into a deliverable). For everything else (quick clarifying questions,
throwaway checks, exploratory back-and-forth that never became an artifact),
`prompt-log` still gets an entry; `ai-audit-log` does not.

## When to run this

After **any** AI prompt/response during HW05 work — no filtering. This
includes things `ai-audit-log`'s guidance says not to bother with (trivial
exchanges, clarifying questions) — the whole point of this file is that
nothing is left out.

Do not defer logging to the end of a session and reconstruct from memory —
append as each interaction happens.

## Format

`reports/prompt-log.md` is a flat, chronological, append-only list — no
review fields, no verdict, just the raw record:

```markdown
# Prompt Log

*Complete, unfiltered record of every AI interaction during HW05. See
`reports/ai-audit-report.md` for the reviewed subset with verdicts.*

## [<N>] <tool> — <H:MM AM/PM DD/MM/YYYY>

**Prompt:**
```
<verbatim prompt, byte for byte, original language>
```

**Output:**
```
<verbatim output, byte for byte, original language>
```

---
```

Number entries sequentially (`[1]`, `[2]`, ...) across the whole file,
independent of `ai-audit-log`'s own `Entry #N` numbering — the two counters
are unrelated and will diverge, that's expected.

## Verbatim rule — same hard exception as ai-audit-log

**Prompt and Output are never translated, paraphrased, "cleaned up,"
summarized, or shortened.** Copy exactly what was sent and exactly what came
back, in whatever language it actually occurred in, including typos and
awkward phrasing. The only allowed trim is collapsing an identical
boilerplate block that repeats many times back-to-back — never trim content
that differs. This file is the raw evidence; if it doesn't match what
actually happened, it's worthless as a record.

## Steps

### Capture from the source that actually exists

Do not hardcode a Claude/Codex transcript directory. Use this order:

1. copy the current user and assistant text while the turn is still visible;
2. use an exported transcript when the current tool provides one;
3. use a repository extractor only when the extractor already exists and its
   transcript source has been verified.

If `reports/tools/extract-prompt-log.py` does not exist, append manually. Do
not create an extractor only to satisfy this skill, and never claim that an
automatic extraction occurred when the environment did not expose a source.

Verify from the HW05 root on Windows:

```powershell
git diff --check -- reports/prompt-log.md
git diff --stat -- reports/prompt-log.md
Select-String -Path reports/prompt-log.md -Pattern '^## \['
```

Spot-check the newest entry against the visible conversation. Include the log
in the commit for the corresponding homework step. Do not create a separate
commit, push, or amend history unless the student explicitly asks.

## Guardrails

- Treat the file as append-only when logging manually. An extractor may rebuild
  it only if its behavior and transcript coverage are verified first.
- Never silently drop a session or renumber hand-maintained entries.
- Do not add a filter that drops interactions, and never paraphrase inside a
  Prompt or Output block to make it shorter.
- Never skip an interaction because it seems too small or because the output
  was rejected/unused — unfiltered means unfiltered.
- Don't merge this file's job into `ai-audit-report.md` or vice versa; the TA
  wants them as two separate files, run both skills.
