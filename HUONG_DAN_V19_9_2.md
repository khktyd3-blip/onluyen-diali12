# V19.9.2 — Sửa luồng luyện tập trong Trạm kĩ năng

- Tách 143 công thức (Kiến thức) và 50 bài tập bổ sung (Luyện tập tương tác) cho 5 chủ đề tính toán: Xử lí số liệu, Tự nhiên, Dân cư, Kinh tế, Đổi đơn vị.
- Các câu hỏi bổ sung có ô nhập kết quả, nút Kiểm tra, Xem lời giải, thống kê số câu và điểm; dữ liệu chấm tạm giữ trong bộ nhớ trình duyệt, chưa ghi Firebase.
- Giữ nút luyện tập ngân hàng câu hỏi cũ khi có dữ liệu. Bốn chủ đề kĩ năng còn lại tiếp tục sử dụng cơ chế luyện tập cũ, không tuyên bố đã chuyển sang cơ chế mới.
- Không thay đổi cấu trúc Firestore, danh sách học sinh hoặc tiến độ.
- Chỉ triển khai trên nhánh thử nghiệm. Kiểm tra trên Vercel với một tài khoản thử trước khi đưa lên main.

Kiểm thử cần làm: Vào Kĩ năng → Tính toán dân cư và lao động → Luyện tập tương tác (17 câu), nhập 500 cho câu mật độ dân số; thử câu sai, xem lời giải; quay lại kiến thức; lặp lại với Tự nhiên (17), Kinh tế (8), Xử lí số liệu (6), Đổi đơn vị (2). Kiểm tra thêm 4 chủ đề cũ.
