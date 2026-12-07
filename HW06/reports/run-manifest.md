# M1 Smoke Run Manifest

## Run identity

| Field | Value |
|---|---|
| Run | `M1-CONTRACT-SMOKE-20261204` |
| Date/time zone | 04/12/2026, ICT (UTC+7) |
| SUT revision | `85af3ba875c88283615e22cb108f13e2fccaf0e9` |
| Disposable root | `D:/testing/CSC13003/Software-testing/HW06/.runtime/sut-m1-20261204-000755` |
| Server working directory | Disposable root `backend/` |
| Start command | `node.exe server.js` |
| Observed Node PID/start | PID `21508`, 04/12/2026 12:16:13 AM ICT |
| Base URL | `http://127.0.0.1:3000` |
| Newman | `6.2.1`, installed under ignored `.runtime/newman` |

The start command was issued with the disposable backend as the explicit working directory. Windows
denied a later CIM command-line query, so this manifest does not claim command-line evidence that was
not available. Process executable/start time, controlled working directory, listener behavior, source
hashes, and unchanged original database hash provide the recorded isolation evidence.

## Isolation checks

| Check | Result |
|---|---|
| No Node backend before copy/start | PASS |
| Original DB SHA-256 before start | `2F7F1A52377CFCF8674623F79F95B2A5EB13579F0801DFB8B54DD198FADCC9C8` |
| Original/disposable `server.js` hash match | PASS — `E2263811A1690A63A7DBB4446C3FD33FB87F50D073D9F8CDFAB7083A52F5E8ED` |
| Server started from disposable working directory | PASS |
| Original DB hash while disposable server ran | unchanged |
| Original DB SHA-256 after stop | `2F7F1A52377CFCF8674623F79F95B2A5EB13579F0801DFB8B54DD198FADCC9C8` |
| Port 3000 listener after stop | none |
| HW06 backend Node process after stop | none; unrelated Adobe node process remains |

The disposable database changed as expected after destructive startup; its post-run SHA-256 is
`4D078A18243748D678484310020AAC037B706BA79889A6D301FD8323F22F58E1`.

## Collection execution

| Metric | Result |
|---|---:|
| Iterations | 1 |
| Requests | 8 |
| Failed requests | 0 |
| Assertions | 19 |
| Failed assertions | 0 |
| Newman-reported duration | 1952 ms |
| Average response time | 77 ms |

Requests covered two login/setup calls, one positive smoke call for each selected API, one FR-17
verification call, and two cleanup calls. Every executed request passed the collection-level
`X-Student-Id: 23120170` assertion.

## Cleanup verification

Read-only queries against the disposable database after Newman completed returned:

```json
{"users":2,"coupons":4,"m1_users":0,"m1_coupons":0,"coupon_usage":0}
```

This matches the two seeded users and four seeded coupons, with no M1 registration fixture, M1 coupon,
or usage record left behind.

## Evidence files and hashes

| File | SHA-256 |
|---|---|
| `api-tests/collections/HW06-M1.postman_collection.json` | `5DD856F4F998CC2E7936A5CE8AEBCB57BAD95FE1322B7F473EB5CBCAE9D2ABFF` |
| `newman/reports/m1/m1-smoke-console.txt` | `A95D542AD4E96E0DCAB3F2B2D4025A4BBC2D796E8A21AEE9CB5262ADB3655BB8` |
| `newman/reports/m1/m1-smoke-sanitized.json` | `97AA67C6EC4C0D73C3D57501E06249BA9EFC89A9D3C14A84B0926ECAB8513AA7` |

The raw Newman JSON reporter output contains resolved credentials/JWT data. It was moved to ignored
`.runtime/private-evidence/m1-smoke.raw.json` and is not a submission artifact. The committed-facing
sanitized projection retains stats, response metadata, assertion outcomes, and the student header while
omitting bodies, Authorization, tokens, cookies, and credentials.

## Evidence limitations

- CLI and sanitized JSON are real Newman evidence, not screenshots.
- The mandatory real Postman Console screenshot was pending at that time; it is now `reports/screenshots/m1-student-header.png`.
- This run is a positive connectivity/contract smoke, not the final >=35-case suite and not evidence
  that every requirement is implemented correctly.

