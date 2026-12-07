# M5 Full-Suite Summary (local, disposable SUT)

One command reproduces the whole requirement suite from a clean state:

```text
node api-tests/scripts/run-suite.js --scope full --sut <SUT repo> --out newman/reports/full-suite
```

The script copies the SUT backend **without** `database.sqlite`, lets the server create and seed a new database, starts the fixture helper, runs the
FR-01 external adapters (concurrency + isolated-DB evidence), then the three Newman collections, stops everything and writes evidence.

## Run facts

| Field | Value |
|---|---|
| Run tag | `local-full-20261207` (07/12/2026 ICT) |
| SUT revision | `85af3ba875c88283615e22cb108f13e2fccaf0e9` (backend source unchanged; database created fresh in the disposable workspace) |
| Original DB SHA-256 before / after | `2F7F1A52377CFCF8674623F79F95B2A5EB13579F0801DFB8B54DD198FADCC9C8` / unchanged |
| Servers after the run | stopped; no listener on 3000/3100 |
| Newman exit | 1 for every collection — the suite is red because of genuine defects, not hidden |
| Secret scan | no JWT prefix, seeded or registration password or SUT key in console/HTML/JSON |

## Totals and reconciliation with M2–M4

| Collection | AI | Student | Executed | Requests | Assertions | Assertion failures | PASS | FAIL | CAPTURED | INCOMPLETE | Bugs |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| FR-01 | 50 | 5 | 55 | 283 | 651 | 27 | 26 | 28 | — | 1 | 3 |
| FR-09 | 51 | 7 | 58 | 915 | 856 | 53 | 21 | 20 | 16 | 1 | 4 |
| FR-17 | 59 | 6 | 65 | 757 | 762 | 88 | 19 | 28 | 17 | 1 | 3 |
| **Total** | **160** | **18** | **178** | **1,955** | **2,269** | **168** | **66** | **76** | **33** | **3** | **10** |

Case-by-case comparison with `fr01|fr09|fr17-case-results.json` from the milestones: **0 differences in 178 cases**
(`reconciliation.differences` is empty in `newman/reports/full-suite/suite-summary.json`).

Notes for the final report:

- FR-01 has no `CAPTURED` outcome; its 14 exploratory cases were counted as PASS in M2 because they have no failing assertion. FR-09/FR-17 use `CAPTURED`.
- The table above is the automated run. Its three INCOMPLETE cases (`TC-FR01-041`, `TC-FR09-047`, `TC-FR17-052`) are SEC-04 UI-rendering checks with UI screenshots in `reports/screenshots/`.
- After the manual UI check, `TC-FR01-041` is `FAIL` (`BUG-FR01-008`): final totals **66 PASS / 77 FAIL / 33 CAPTURED / 2 INCOMPLETE, 11 bugs**. `TC-FR09-047` and `TC-FR17-052` stay `INCOMPLETE` until the student decides.

## Evidence files

`newman/reports/full-suite/{fr01,fr09,fr17}/` each hold `*-newman-console.txt`, `*-newman-report.html`, `*-newman-sanitized.json`, `*-case-results.json`;
`fr01/external/` holds the five external-adapter results; `suite-summary.json` holds the totals and the reconciliation.
