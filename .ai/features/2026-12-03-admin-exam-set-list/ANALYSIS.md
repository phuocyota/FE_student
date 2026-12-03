# Existing system analysis
- FE: `src/pages/admin/AdminDashboard.jsx` — các mục dạng nút mở/đóng; `src/components/admin/AdminDirectoryTable.jsx` — mẫu bảng (search, phân trang, AbortController, toast).
- FE: `src/api/admin.js:adminRequest` gắn `adminAccessToken`; `src/utils/adminPagination.js:normalizeAdminPagination`.
- FE: `src/api/endpoint.js:API.EXAM_SET` đã có `DETAIL`, `GET_BY_SUBJECT`.
- FE: route `/exam-set-detail/:examSetId` không bọc ProtectedRoute (`src/App.jsx:91`).
- BE (teacher-management): `GET /exam-set` (`src/exam-set/exam-set.controller.ts`) — cần token bất kỳ, query page/size/classId/gradeId/subjectId/status/search, trả `{ data, page, size, total }`; item có `id, name, description, image, classId, classIds, status`. Không trả tên khối/môn.
- BE status enum: `src/exam-set/enum/exam-set-status.enum.ts`.
- Repo không có root AGENTS.md → developer: claude.
