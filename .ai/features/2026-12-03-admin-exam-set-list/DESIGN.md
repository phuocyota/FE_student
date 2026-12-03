# Solution design (cập nhật theo user 2026-12-03)
- Dùng API sẵn có `GET /grade?isGetAllDetail=true` qua `getGrades()` (`src/api/grade.js`), không gọi `/exam-set`, không đổi BE.
- `src/components/admin/AdminExamSetList.jsx` (mới): hiển thị khối → môn → đề (mỗi khối là `<details>` mở/đóng), ô tìm theo tên đề/môn (không phân biệt dấu), tổng số khối/đề, nút "Xem" mở `/exam-set-detail/:id` ở tab mới.
- `src/pages/admin/AdminDashboard.jsx`: thêm mục mở/đóng "Tất cả đề thi".
- Giới hạn: chỉ hiện đề đã gắn lớp (theo logic API grade); API grade mặc định size 100 khối.
