# V19.6 – bản thử nghiệm dựa trên ZIP GitHub 22/12/2026

**CHƯA TRIỂN KHAI. KHÔNG GHI ĐÈ PRODUCTION TRƯỚC KHI THỬ NGHIỆM.**

## Đã thay đổi
- Chỉ trong `Quan_tri_Giao_vien_Dia_li_12.html`: giãn nút đọc toàn bộ kết quả từ 1 phút thành 15 phút, tăng cảnh báo xác nhận, bỏ `includeMetadataChanges:true` ở listener theo dõi lớp.
- Thêm nhật ký ở Developer Tools > Console: `[V19.6 Firestore READ]` cho các truy vấn `getDocsFromServer` gọi qua `tc.F`. Dòng `documents` là số tài liệu trả về của truy vấn, không phải số lượt đọc được tính phí chính xác. Nhật ký này không gọi Firestore thêm.
- Không thay đổi mã học sinh, các collection, Firestore Rules, kết quả, phiên làm bài, cấu trúc ngân hàng, hay trang học sinh.

## Chưa xử lí triệt để
- Khi đăng nhập, trang quản trị vẫn tải toàn bộ ngân hàng câu hỏi qua `bankStore.load`, và gọi `loadTheory`. Đây là nguyên nhân tiềm năng của đỉnh lượt đọc, nhưng việc chuyển sang lazy-load cần kiểm thử nhiều phụ thuộc UI trước khi áp dụng.
- Listener theo dõi lớp vẫn đọc ba collection khi màn hình theo dõi được mở.
- Không có phép đo Firebase thực tế; không khẳng định mức giảm chi phí.

## Kiểm thử
1. Giữ nguyên nhánh chính GitHub, tạo nhánh thử nghiệm từ ZIP này; để Vercel tạo Preview.
2. Trên Preview đăng nhập giáo viên, mở F12 > Console, lọc `[V19.6 Firestore READ]`, ghi lại collection, số tài liệu và thời gian. Không mở nhiều tab quản trị cùng lúc.
3. Kiểm thử danh sách lớp, giao đề, ngân hàng, học liệu, công bố, lịch sử, theo dõi tập trung, học sinh demo; không dùng dữ liệu thật để xóa thử.
4. So sánh Firebase Usage/Query Insights. Chỉ hợp nhất Production sau khi tất cả chức năng kiểm thử đạt.

## Lưu ý về ZIP
Đây là toàn bộ kho nguồn tải lên, không phải chỉ các tệp cần thay thế. Không đẩy nguyên ZIP lên thư mục đang chạy mà không kiểm tra các thay đổi khác.
