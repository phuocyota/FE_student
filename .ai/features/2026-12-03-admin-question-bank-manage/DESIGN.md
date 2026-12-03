# Solution design (user chốt 2026-12-03)
- Phạm vi: chỉ upload đề PDF + xoá tài nguyên cho đề có sẵn trong bộ đề. ZIP và tạo đề mới làm sau. Không làm gỡ/xoá đề.
- `src/api/endpoint.js`: `API.ADMIN.QUESTION_BANK_RESOURCE`, `API.ADMIN.QUESTION_BANK_IMPORT_PDF`.
- `src/api/admin.js`: `removeAdminQuestionBankResource` (DELETE /question-bank/:id/resource), `importAdminQuestionBankPdf` (FormData, POST /question-bank/:id/import-pdf, token admin).
- `src/pages/admin/AdminExamSetView.jsx`: `QuestionBankTools` cho đề đang chọn — nút "Tải đề PDF (thêm câu)" (xác nhận nếu đề đã có câu, vì backend cộng thêm) và "Xoá tài nguyên" (xác nhận). Sau thao tác tăng `version` để tải lại bộ đề + câu hỏi.
