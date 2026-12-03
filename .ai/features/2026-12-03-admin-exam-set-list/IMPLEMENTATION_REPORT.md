# Implementation report — 2026-12-03-admin-exam-set-list (developer: claude)
## Changed files
- `src/components/admin/AdminExamSetList.jsx` (mới)
- `src/pages/admin/AdminDashboard.jsx`
## Validation (2026-12-03)
- `npx eslint` 2 file: sạch.
- `npm run build`: pass (chỉ cảnh báo chunk > 500 kB có sẵn).
- `node --test tests/*.test.js`: 63/63 pass.
- Chưa xem trên trình duyệt.
## Lần 2 — khối "Chưa phân loại"
- Sửa: `src/api/endpoint.js` (API.ADMIN.EXAM_SET), `src/api/admin.js` (listAllAdminExamSets), `src/components/admin/AdminExamSetList.jsx`.
- ESLint 3 file sạch, build pass, 63/63 test pass. Chưa commit/deploy.
## Lần 3 — trang xem đề trong admin
- Mới: `src/pages/admin/AdminExamSetView.jsx`, route `/admin/exam-sets/:examSetId` (bọc AdminRoute) trong `src/App.jsx`.
- Nút "Xem" trong `AdminExamSetList.jsx` chuyển sang trang admin (cùng tab), không mở trang làm bài HS.
- API: `getAdminExamSetDetail`, `getAdminQuestionBankQuestions` (`src/api/admin.js`), endpoint mới trong `src/api/endpoint.js`.
- ESLint 5 file sạch, build pass. Chưa xem trên trình duyệt.
## Sai lệch so với design ban đầu
- Đổi nguồn dữ liệu sang `GET /grade?isGetAllDetail=true` theo yêu cầu user.
