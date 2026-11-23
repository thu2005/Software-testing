# AI Critique

Trong HW05, AI hữu ích khi biến yêu cầu thành workflow kiểm tra được, nhưng nhiều output ban đầu
chỉ “hợp lý” chứ chưa đúng với SUT. Entry #1 đề xuất Dashboard và Update Coupon dù source không
có endpoint tương ứng vì AI chưa đối chiếu contract. Các Entry #4–#10 cho thấy lỗi nghiêm trọng
hơn trong thực thi: global-count assertion tạo false failure khi chạy đồng thời, `couponCode`
được dựng trước lúc đọc CSV gây collision, PowerShell truyền mảng sai làm sinh hàng nghìn thread,
và CIM monitor bị sandbox chặn. AI cũng diễn giải plateau như bằng chứng của SQLite, trong khi dữ
liệu chỉ chứng minh throughput ngừng tăng và latency tăng. Entry #17–#20 cho thấy đọc số tổng hợp
mà không tách request/workflow, warm-up và scheduler-boundary partial iteration có thể tạo claim
capacity hoặc failure sai. Entry #21–#22 tiếp tục phát hiện default path PowerShell và JMeter
option `-p` không an toàn dù proposal nhìn hoàn chỉnh.

Các lỗi này xuất hiện vì mô hình ưu tiên quy trình phổ quát, trong khi contract cục bộ, thứ tự
evaluate của JMeter, semantics PowerShell và noise phần cứng chỉ lộ ra khi chạy thật. Cách khắc
phục là đặt evidence gate sau từng bước: parse JMX, smoke một iteration, kiểm tra sentinel và
cleanup, tái tính percentile từ raw JTL, rồi giữ run lỗi harness ngoài kết luận SUT. Nguyên tắc
mình rút ra là không hỏi AI “hệ thống có nhanh không”, mà yêu cầu một claim nhỏ, nguồn dữ liệu
cụ thể và oracle có thể bác bỏ. AI nên đề xuất và tự động hóa; sinh viên vẫn phải sở hữu contract,
phân loại lỗi và quyết định cuối.
