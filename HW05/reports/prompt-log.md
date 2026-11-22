# Prompt Log

*Complete, unfiltered record of every AI interaction during HW05. See
`reports/ai-audit-report.md` for the reviewed subset with verdicts.*

## [1] OpenAI Codex — 8:59 PM 22/11/2026

**Prompt:**

```text
# Context from my IDE setup:

## Open tabs:
- git-log.txt: Software-testing/HW03/git-log.txt
- SKILL.md: Software-testing/HW05/.agents/skills/prompt-log/SKILL.md
- SKILL.md: Software-testing/HW05/.agents/skills/perf-test-workflow/SKILL.md
- journey.jmx.template: Software-testing/HW05/.agents/skills/perf-test-workflow/templates/journey.jmx.template
- SKILL.md: Software-testing/HW05/.agents/skills/ai-audit-log/SKILL.md

## My request:
[2026.HW05.Performance Testing_En.pdf](<Software-testing/2026.HW05.Performance Testing_En.pdf>) là đề bài homework 5. Chúng ta làm workflow: Workflow:\
Admin Login -> Admin Dashboard / Coupons List -> Create Coupon -> Update Coupon -> Delete Coupon\
\
API endpoints:\
\- POST /api/login\
\- GET /api/admin/dashboard\
\- GET /api/coupons\
\- POST /api/coupons\
\- PUT /api/coupons/${couponId}\
\- DELETE /api/coupons/${couponId}\
\
3 nhóm API:\
\- Auth-heavy: Admin Login\
\- Read-heavy: Admin Dashboard, Coupons List\
\- Transactional: Create / Update / Delete Coupon
@CSC13003-eshop/ là repo EShop. @Software-testing/ là repo bài tập course này. Mọi output của HW05 đều làm trong @Software-testing/HW05/. Như cách các HW trước đã làm (có thể tham khảo thử). Tạo PLAN như cách HW03 đã làm, PLAN gọn và follow các milestone đủ lớn, không quá lắt nhắt. checklist submission nữa. Đối với commit, mình có connect plugin github trong codex, commit bằng cái đó, không push, vì mình dùng SSH.
```

**Output:**

```text
Đã tạo PLAN và submission checklist cho HW05 trong `Software-testing/HW05/`, đồng thời khởi tạo hai log AI bắt buộc theo skill cục bộ.

Điểm cần chốt trước M2: source SUT hiện không có `GET /api/admin/dashboard` hoặc Coupon Update; Create/Delete đang dùng `/api/admin/coupons`. Mình đã đặt contract verification thành quality gate M1 để không tạo test plan dựa trên endpoint không tồn tại.

Chưa commit và không push. Các thay đổi sẵn có trong hai repo được giữ nguyên.
```

---

## [2] OpenAI Codex — 9:16 PM 22/11/2026

**Prompt:**

```text
# Context from my IDE setup:

## Open tabs:
- git-log.txt: Software-testing/HW03/git-log.txt
- SKILL.md: Software-testing/HW05/.agents/skills/prompt-log/SKILL.md
- SKILL.md: Software-testing/HW05/.agents/skills/perf-test-workflow/SKILL.md
- journey.jmx.template: Software-testing/HW05/.agents/skills/perf-test-workflow/templates/journey.jmx.template
- SKILL.md: Software-testing/HW05/.agents/skills/ai-audit-log/SKILL.md

## My request:
workflow các thành viên trước đã chọn, chọn sao cho tránh trùng nhé:&#x20;

1\. Login → Products List → Products Search → Product Detail → Add to Cart → Checkout\
POST /api/login, GET /api/products, GET /api/products?search=${keyword}, GET /api/products/${productId}, POST /api/cart, POST /api/checkout

2. Workflow:\
   Admin Login → Categories List → Products List → Create Category → Update Category → Delete Category\
   API endpoints:\
   &#x20;   POST /api/login\
   &#x20;   GET /api/categories\
   &#x20;   GET /api/products\
   &#x20;   POST /api/categories\
   &#x20;   PUT /api/categories/${categoryId}\
   &#x20;   DELETE /api/categories/${categoryId}\
   3 nhóm API:\
   &#x20;   Auth-heavy: Admin Login\
   &#x20;   Read-heavy: Categories List, Products List\
   &#x20;   Transactional: Create / Update / Delete Category
3. &#x20;luồng Admin Order & User Management nha:                                                          \
   &#x20;                                                                                                                  \
   &#x20;   Workflow:                                                                                                      \
   &#x20;   Admin Login -> View Admin Orders List -> View Users List -> Update Order Status                                \
   &#x20;                                                                                                                  \
   &#x20;   API endpoints:                                                                                                 \
   &#x20;   \- POST /api/login                                                                                              \
   &#x20;   \- GET /api/admin/orders                                                                                        \
   &#x20;   \- GET /api/admin/users                                                                                         \
   &#x20;   \- PUT /api/admin/orders/${orderId}/status                                                                      \
   &#x20;                                                                                                                  \
   &#x20;   3 nhóm API:                                                                                                    \
   &#x20;   \- Auth-heavy: Admin Login (POST /api/login)                                                                    \
   &#x20;   \- Read-heavy: Orders List (GET /api/admin/orders), Users List (GET /api/admin/users)                           \
   &#x20;   \- Transactional: Update Order Status (PUT /api/admin/orders/${orderId}/status - FR-10 / FR-18)\
```

**Output:**

```text
Đã chốt workflow Coupon Management vì không trùng ba scope của các thành viên khác:

`Admin Login → Coupons List → Create Coupon → Verify Coupons List → Delete Coupon → Verify Deletion`

Các endpoint dùng đúng contract hiện có: `POST /api/login`, `GET /api/coupons`, `POST /api/admin/coupons`, `DELETE /api/admin/coupons/${couponId}`. PLAN và checklist đã được cập nhật; Dashboard và Update Coupon được bỏ vì SUT/API spec/FR-17 không có hai operation này.

Chưa commit và không push.
```

---
