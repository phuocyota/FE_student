# Existing system analysis (BE teacher-management)
- `POST /question-bank` (`question-bank.controller.ts:52`, `QuestionBankService.create`): bắt buộc code (≤50), name, totalMarks, examDate, classId; tuỳ chọn examSets → tạo link `exam_set_question_bank`.
- `PATCH /question-bank/:id` (`QuestionBankService.update`): chỉ sửa thông tin; `totalQuestions` GHI ĐÈ bằng số trong body (không tự đếm); `examSets` nếu gửi thì XOÁ HẾT link cũ rồi ghi lại (`replaceQuestionBankExamSets`).
- `POST /:id/import-zip` (`QuestionBankZipImportService.importExamFromZip → replaceResources`): GHI ĐÈ — xoá links/sections/câu hỏi mồ côi + file audio/ảnh cũ, rồi tạo mới, trong transaction.
- `POST /:id/import-pdf` (`QuestionBankImportService.importExamFromPdf → persistParsedQuestions`): TĂNG THÊM — không xoá câu cũ, tạo thêm câu + section mới, `totalQuestions = count` sau import; không chạy trong transaction (lỗi giữa chừng có thể để lại một phần câu hỏi).
- `DELETE /:id/resource` (`removeResource`): xoá toàn bộ câu hỏi/đáp án/section (câu dùng chung với đề khác được giữ), xoá file, `totalQuestions = 0`; giữ đề và link bộ đề.
- `GET /question-bank/max-code`: code lớn nhất (dùng gợi ý mã mới).
- Không endpoint nào có `@Roles` → mọi tài khoản đăng nhập đều gọi được (rủi ro sẵn có).
- FE: `src/pages/admin/AdminExamSetView.jsx`, `src/api/admin.js` (adminRequest). Upload file cần FormData (apiRequest đang ép Content-Type JSON → cần nhánh riêng).
