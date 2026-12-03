# Requirements — Thêm đề thi, xoá tài nguyên đề thi trong trang admin

## Goal
Trong trang admin xem bộ đề (`/admin/exam-sets/:id`), admin thêm được đề thi (question bank) vào bộ đề và xoá toàn bộ câu hỏi/đáp án (tài nguyên) của một đề.

## Functional requirements
- FR-1 "Thêm đề thi": form tạo đề (tên, mã, lớp, tổng điểm, ngày thi, thời gian, số lần làm) → `POST /question-bank` với `examSets: [{ examSetId, order: max+1 }]`; tuỳ chọn tải file đề ngay sau khi tạo.
- FR-2 "Xoá tài nguyên": nút trên từng đề → hộp xác nhận → `DELETE /question-bank/:id/resource` → tải lại danh sách câu hỏi (0 câu).
- FR-3 Tải file đề cho đề đang chọn: ZIP (`POST /:id/import-zip`, THAY TOÀN BỘ) và/hoặc PDF (`POST /:id/import-pdf`, THÊM VÀO) — ghi rõ hành vi trên nút.

## Acceptance criteria
- AC-1: Thêm đề → tab mới xuất hiện trong bộ đề, đúng thứ tự cuối.
- AC-2: Xoá tài nguyên → đề còn 0 câu, bộ đề vẫn giữ đề.
- AC-3: Import hiển thị số câu sau import và cảnh báo (warnings) nếu có.
- AC-4: ESLint sạch, build pass.

## Open questions
- Q1: Định dạng file khi thêm đề: ZIP, PDF hay cả hai?
- Q2: Có cần nút "Xoá đề khỏi bộ đề"/"Xoá hẳn đề" không (ngoài phạm vi hiện tại)?
- Q3: Lớp mặc định khi tạo đề (ví dụ ĐỊNH HƯỚNG cho bộ Rung chuông vàng)?
