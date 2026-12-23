# V19.6 – Giảm đọc Firestore và duyệt 200 câu kĩ năng (chưa deploy)

## Đã thay đổi trong mã nguồn
- Đăng nhập quản trị không tải ngay toàn bộ ngân hàng câu hỏi và học liệu; chỉ tải khi mở chức năng cần thiết.
- Mặc định mở Tổng quan thay vì Theo dõi lớp để tránh tự mở các bộ lắng nghe kết quả thời gian thực.
- Bỏ xử lí sự kiện metadata-only tại bộ theo dõi lớp.
- Giới hạn nút làm mới kết quả toàn trường: 15 phút giữa hai lần tải thành công (thay cho 1 phút).
- Thêm mục **Duyệt kĩ năng** ở trang quản trị. Giáo viên chọn tệp `DU_LIEU_200_CAU_CHI_DUNG_DE_DUYET.json` từ máy; xem câu hỏi, đáp án, cảnh báo, đánh dấu Đạt/Cần sửa, xuất báo cáo thẩm định. Việc duyệt này không phát sinh truy vấn Firestore và không tự công bố.

## Tình trạng bộ 200 câu
- 200 câu ở trạng thái CHƯA THẨM ĐỊNH SGK; dữ liệu gợi ý khối lớp chưa xác nhận. Không tự đưa lên web học sinh hoặc Firebase.
- Tệp JSON có đáp án: **không tải tệp này lên GitHub/Vercel**, vì các tệp tĩnh trong kho công khai có thể bị học sinh tải về.
- Tệp JSON chỉ đi kèm ở bên ngoài thư mục website trong gói ZIP để giáo viên chọn cục bộ khi duyệt.
- Sau khi thẩm định mới xây dựng và công bố gói câu hỏi an toàn qua cơ chế quản trị/học liệu hiện có. Hiện CHƯA có 200 câu công bố cho học sinh.

## Chưa kiểm thử thực tế
- Kiểm tra cú pháp JavaScript đã chạy bằng Node.js; chưa đăng nhập thử Firebase hoặc xác nhận lượt đọc tính phí giảm bao nhiêu.
- Lần đầu mở Ngân hàng/Giao đề vẫn tải toàn bộ ngân hàng; các thao tác này có thể còn tốn nhiều lượt đọc.
- Không sửa Firebase Rules, không xóa/migrate dữ liệu học sinh. Tuy nhiên, không nên triển khai thẳng Production trước khi kiểm thử Preview.

## Quy trình an toàn
1. Giữ nguyên Production. Tạo nhánh thử nghiệm từ GitHub hiện tại.
2. Chỉ tải nội dung thư mục `onluyen-diali12-main/` lên nhánh thử nghiệm, không tải JSON đáp án ngoài thư mục này.
3. Mở Vercel Preview, kiểm tra đăng nhập, danh sách lớp, Ngân hàng, Giao đề, Theo dõi lớp và bài demo.
4. Trong trang quản trị Preview, chọn **Duyệt kĩ năng** > chọn tệp JSON trên máy > kiểm tra từng câu > Xuất kết quả thẩm định.
5. Chỉ hợp nhất nhánh sau khi kiểm thử chức năng; chưa công bố 200 câu cho học sinh.

## Khôi phục
Nếu Preview gặp lỗi, bỏ nhánh thử nghiệm. Nếu đã triển khai Production, revert commit trên GitHub. Không xóa Firebase.
