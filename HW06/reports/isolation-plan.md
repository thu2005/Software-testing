# M1 Database Isolation Plan

## Destructive startup behavior

`CSC13003-eshop/backend/database.js` opens `backend/database.sqlite` and immediately calls
`initDatabase()`. Startup executes `DROP TABLE IF EXISTS` for all application tables, recreates them,
and inserts seed rows. Starting the backend from the original working copy is therefore prohibited.

## Isolation mode used for M1

- Mode: disposable backend workspace.
- Original SUT: `D:/testing/CSC13003/CSC13003-eshop`.
- Disposable root: `D:/testing/CSC13003/Software-testing/HW06/.runtime/sut-m1-20261204-000755`.
- Server working directory: disposable root `backend/` only.
- Original database SHA-256 before copy/start:
  `2F7F1A52377CFCF8674623F79F95B2A5EB13579F0801DFB8B54DD198FADCC9C8`.
- Before copy/start, no EShop backend/listener was found. A later safe process view showed one unrelated
  Adobe Creative Cloud `node.exe`; it was not touched.
- Before start, disposable and original `database.sqlite` hashes matched; disposable and original
  `server.js` hashes also matched.

The disposable directory is ignored by `HW06/.gitignore`. It is runtime state, not submission
evidence. After smoke execution, the original database hash and process command line must be checked
again and recorded in `run-manifest.md`.

## Rules for all local runs

1. Resolve the server working directory and verify it is underneath `Software-testing/HW06/.runtime/`.
2. Check that no Node process is running from `CSC13003-eshop/backend`.
3. Start exactly one disposable server process.
4. Record PID, command line, base URL, timestamps, source revision, and pre/post original DB hash.
5. Stop the process and confirm port/process cleanup before declaring the run complete.

## CI rule

CI must use a clean checkout and a new job-local database. It must not cache, download, upload, or
reuse `database.sqlite` from the developer working copy or a prior job.

## Backup/restore fallback

Not used for this M1 run. If disposable execution is unavailable, the fallback requires: stop server →
byte-for-byte backup outside the backend directory → record checksum → run → stop server → restore →
verify the original checksum. Missing any step blocks execution.

