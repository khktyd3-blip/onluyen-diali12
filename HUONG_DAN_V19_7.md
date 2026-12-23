# V19.7 – Thư viện công thức và bài tập tự cập nhật (bản thử nghiệm)

## Nội dung
- 96 công thức/dạng tính và 30 bài tập trả lời ngắn mẫu, chưa qua duyệt toàn bộ theo SGK.
- Trang giáo viên: Quan_li_ki_nang_Giao_vien_V197.html
- Trang học sinh: Kho_ki_nang_Hoc_sinh_V197.html
- Dữ liệu nền: cong-thuc-v197.json
- Giữ nguyên 200 câu hỏi kĩ năng V19.6 và dữ liệu Firebase hiện có.

## Thử nghiệm
1. Chỉ đưa lên nhánh v19-6-test, không đưa lên main.
2. Vào trang quản trị cũ, chọn Quản lí công thức & bài tập.
3. Đăng nhập tài khoản Firebase giáo viên, sửa/thêm một mục, xuất sao lưu JSON, bấm Công bố.
4. Mở trang học sinh V19.7 và xác nhận nội dung đã cập nhật.
5. Nếu báo permission-denied: **không sửa quy tắc Firestore một cách tùy tiện**; cần rà soát rules để chỉ UID giáo viên được ghi và học sinh chỉ được đọc tài liệu công khai. Tài liệu sử dụng: dia12V13Theory/skills197-library.

## Giới hạn cần lưu ý
- Đây là phiên bản thử nghiệm: chưa kiểm thử thao tác ghi/đọc trên dự án Firebase thật.
- Câu hỏi giáo viên bổ sung xuất hiện trong kho bài tập V19.7, **chưa tự động nhập vào chế độ chấm điểm 200 câu V19.6**.
- Chỉ hỗ trợ nhập/xuất JSON; chưa hỗ trợ Excel. Các nội dung nhập vào được lưu thành một tài liệu JSON trong Firestore, giới hạn an toàn 850 KB.
- Dữ liệu nền là bản nháp chuyên môn, cần giáo viên kiểm tra trước khi sử dụng rộng rãi.
