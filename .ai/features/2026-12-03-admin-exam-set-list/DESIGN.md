# Solution design (cập nhật theo user 2026-12-03)
- Dùng API sẵn có `GET /grade?isGetAllDetail=true` qua `getGrades()` (`src/api/grade.js`), không gọi `/exam-set`, không đổi BE.
- `src/components/admin/AdminExamSetList.jsx` (mới): hiển thị khối → môn → đề (mỗi khối là `<details>` mở/đóng), ô tìm theo tên đề/môn (không phân biệt dấu), tổng số khối/đề, nút "Xem" mở `/exam-set-detail/:id` ở tab mới.
- `src/pages/admin/AdminDashboard.jsx`: thêm mục mở/đóng "Tất cả đề thi".
- Bổ sung (user 2026-12-03): khối "Chưa phân loại" lấy toàn bộ đề qua `GET /exam-set` (admin token, duyệt hết các trang size 100, hàm `listAllAdminExamSets` trong `src/api/admin.js`), lọc đề không có `classId`/`classIds`. Hiện trạng thái Nháp/Đã xuất bản.
- API grade mặc định size 100 khối.
