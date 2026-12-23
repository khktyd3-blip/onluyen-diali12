V19.6.2 — sửa lỗi tải học liệu trên Vercel Preview (23/12/2026)

Đối chiếu V19.0, V19.2, V19.6.1: cả hai bộ tải JSON dùng credentials: omit.
Khi Preview Deployment Protection bật, trình duyệt có thể mở JSON trực tiếp (có cookie) nhưng fetch bỏ cookie nên bị chuyển hướng xác thực và Failed to fetch.

Thay đổi giới hạn:
1. content-v19.js: fetch JSON gửi cookie cùng nguồn (credentials: same-origin).
2. content-v192.js: tương tự cho manifest và 47 tệp học liệu.
3. Trang học sinh: tăng query version hai bộ tải thành 19.6.2.
4. sw-v19.js: cập nhật cache shell sang phiên bản 6.

Không sửa mã Firebase, tiến độ học sinh, quản trị, 200 câu hỏi, manifest hoặc 47 tệp JSON.
Không cập nhật main trước khi thử trên v19-6-test.

Kiểm thử: mở Preview đã đăng nhập Vercel, dùng Ctrl+Shift+R. Nếu vẫn báo lỗi, kiểm tra Preview Deployment Protection hoặc gửi thông báo mới để xác định bước tiếp theo.
