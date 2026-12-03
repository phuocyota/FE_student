# Requirements — Trang admin xem tất cả đề thi

## Business goal
Admin xem được toàn bộ bộ đề thi (exam_set) trong hệ thống để kiểm tra, kể cả đề chưa gắn lớp (không hiện ở `GET /grade?isGetAllDetail=true`).

## In scope / out of scope
- In: mục mới "Tất cả đề thi" trong `/admin` (AdminDashboard), bảng phân trang + tìm kiếm + lọc trạng thái, link xem chi tiết đề.
- Out: tạo/sửa/xóa đề; thay đổi BE; thay đổi `GET /grade`.

## Functional requirements
- FR-1: Gọi `GET /exam-set?page&size&search&status` bằng admin token (API sẵn có, chỉ cần đăng nhập).
- FR-2: Cột: Tên đề, Trạng thái, Số lớp đã gắn (hiện "Chưa gắn lớp" nổi bật khi `classIds` rỗng), Thao tác "Xem" mở `/exam-set-detail/:id` ở tab mới.
- FR-3: Tìm kiếm theo tên/mô tả, lọc trạng thái (Tất cả/DRAFT/PUBLISHED/...theo enum BE), phân trang 20/trang.

## Acceptance criteria
- AC-1: Đăng nhập admin → mở mục "Tất cả đề thi" → thấy danh sách có tổng số đề.
- AC-2: Tìm kiếm, lọc trạng thái, chuyển trang hoạt động.
- AC-3: Đề chưa gắn lớp có nhãn "Chưa gắn lớp".
- AC-4: `npm run build` pass, ESLint các file mới sạch.
