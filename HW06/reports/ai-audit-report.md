# AI Audit Report

**Student:** Nguyễn Đoàn Xuân Thu  
**Student ID:** 23120170  
**Review date:** 04/12/2026

## Verdict Summary

| Verdict | Count |
|---|---:|
| VALID | 0 |
| INVALID | 0 |
| INCOMPLETE | 1 |
| **Total** | **1** |

## Entry #1 — M1 baseline, contracts, smoke test and generator design

**Tool / model:** OpenAI Codex  
**Interaction timestamp:** 12:22 AM 04/12/2026  
**Artifact:** M1 disposable SUT, contract drafts, Postman/Newman smoke test and evidence

### Prompt

```text
# Context from my IDE setup:

## Open tabs:
- prompt-log.md: Software-testing/HW06/reports/prompt-log.md

## My request:
Thực hiện M1 và hoàn thành tối đa các quality gate/output của M1.
Lưu ý: dùng disposable workspace, tuyệt đối không chạy backend từ working copy gốc; không tự vẽ diagram hoặc tự xác nhận API không trùng; không bịa evidence/human verdict
```

### AI Output

```text
M1 đã được thực hiện tối đa trong phạm vi không cần xác nhận của sinh viên. Trạng thái chi tiết nằm tại [m1-status.md](D:/testing/CSC13003/Software-testing/HW06/reports/m1-status.md).

Kết quả thực thi:

- Backend chỉ chạy từ disposable workspace `HW06/.runtime/sut-m1-20261204-000755`; không chạy từ working copy gốc.
- Database gốc giữ nguyên SHA-256 `2F7F…C9C8` trước, trong và sau run. Disposable server đã dừng và port 3000 không còn listener.
- Newman 6.2.1 chạy 8 request, 19 assertion, 0 failure; cả 8 request đều có `X-Student-Id: 23120170`.
- Fixture cleanup đạt: disposable DB còn đúng 2 seed user, 4 seed coupon, và không còn M1 user/coupon/usage.
- Raw Newman JSON chứa credential/JWT được giữ trong `.runtime` đã ignore; [bản sanitized](D:/testing/CSC13003/Software-testing/HW06/newman/reports/m1/m1-smoke-sanitized.json) và [console output](D:/testing/CSC13003/Software-testing/HW06/newman/reports/m1/m1-smoke-console.txt) không chứa password/JWT đã dùng.

Đã tạo ba contract draft [FR-01](D:/testing/CSC13003/Software-testing/HW06/test-cases/fr01/contract.md), [FR-09](D:/testing/CSC13003/Software-testing/HW06/test-cases/fr09/contract.md), [FR-17](D:/testing/CSC13003/Software-testing/HW06/test-cases/fr17/contract.md), collection skeleton, environment placeholder-only, isolation plan, environment baseline, [run manifest](D:/testing/CSC13003/Software-testing/HW06/reports/run-manifest.md) và pseudocode draft.

M1 chưa được đóng hoàn toàn. Bốn gate vẫn `PENDING HUMAN`: xác nhận bộ API không trùng; review contract/pseudocode và ghi AI Audit verdict; chụp Postman Console screenshot thật; tự thiết kế/vẽ diagram. Mình không tạo diagram, không tự xác nhận uniqueness và không ghi human verdict. Chưa commit hoặc push.
```

### Student Verdict

**INCOMPLETE**

### Student Reasoning

Tôi đánh giá output này là `INCOMPLETE` vì AI đã tạo và chạy được phần kỹ thuật của M1 nhưng chưa hoàn tất toàn bộ M1. Chính output cũng xác định còn bốn gate cần sinh viên thực hiện hoặc xác nhận: kiểm tra bộ ba API không trùng, review contract/pseudocode và đưa ra human verdict, chụp evidence thật từ Postman Console, và tự thiết kế/vẽ diagram.

### Student Fix

Tôi đã bổ sung các phần còn thiếu để hoàn tất M1:

1. Xác nhận bộ ba FR-01 + FR-09 + FR-17 không trùng lựa chọn của thành viên khác và ghi nhận trong `reports/m1-scope-traceability.md`.
2. Review ba contract FR-01, FR-09, FR-17 cùng pseudocode; giữ rõ các specification gap và làm rõ cách dùng source inspection cho lifecycle của FR-09 mà không biến implementation thành requirement oracle.
3. Chụp Postman Console thật tại `reports/screenshots/m1-student-header.png`; ảnh thể hiện đủ 8 request log có `X-Student-Id=23120170`.
4. Tự thiết kế/vẽ generator diagram, lưu source tại `diagrams/test-generator.drawio` và export `diagrams/test-generator.png`.
5. Yêu cầu tạo AI Audit này và tự chốt verdict tổng là `INCOMPLETE`.

### Evidence Checked

- `reports/m1-scope-traceability.md`
- `test-cases/fr01/contract.md`
- `test-cases/fr09/contract.md`
- `test-cases/fr17/contract.md`
- `reports/test-generator-design.md`
- `reports/screenshots/m1-student-header.png`
- `diagrams/test-generator.drawio`
- `diagrams/test-generator.png`
- `reports/m1-status.md`

