# V19.6.1 – Sửa lỗi tải học liệu

- Bổ sung `hoc-lieu-v19.json` được tái tạo từ đúng 47 phần học liệu V19.2, để đường dự phòng có dữ liệu thực.
- Giữ nguyên toàn bộ 47 phần học liệu, manifest, 200 câu hỏi kỹ năng, chức năng giáo viên và học sinh.
- Khi cả hai nguồn đều lỗi, hiển thị nguyên nhân V19.2 và V19 thay vì chỉ thông báo chung.
- Đổi phiên bản cache của JavaScript và service worker để tránh tải lại mã cũ.

## Cập nhật an toàn
1. Chỉ cập nhật nhánh `v19-6-test`, chưa cập nhật `main`.
2. Giải nén ZIP; tải nội dung **bên trong** thư mục `onluyen-diali12-main` lên thư mục gốc nhánh thử nghiệm (không tải cả thư mục bọc ngoài).
3. Đợi Vercel báo Ready; mở Preview bằng cửa sổ ẩn danh và kiểm tra học liệu, đăng nhập, luyện bài.
4. Chỉ cân nhắc đưa lên `main` sau khi xác nhận các bài kiểm tra hoạt động.

Không có thao tác ghi/xóa Firebase; bản ZIP này không tự triển khai.
