# Implementation report — 2026-12-03-admin-question-bank-manage (developer: claude)
- Files: `src/api/endpoint.js`, `src/api/admin.js`, `src/pages/admin/AdminExamSetView.jsx`.
- ESLint 3 file sạch; `npm run build` pass; `node --test` 63/63 pass. Chưa thử trên trình duyệt / chưa import thật.
## Lần 2 (BE + FE)
- BE `removeResource`: xoá cả ảnh lẫn AUDIO của câu hỏi/đáp án; dọn câu hỏi mồ côi trong `uploads/question-banks/<id>/` (import PDF lỗi giữa chừng); chỉ xoá file không còn bản ghi nào dùng; xoá file sót trong thư mục đề rồi xoá thư mục nếu trống (`UploadService.listFolderFilePaths`, `removeFolderIfEmpty`). Không đụng bản sao NAS `uploads_backup`.
- BE `findQuestions`: thêm `chain` (phần gốc + phần nối next_content) cho câu hỏi, `nextContent`/`meta` cho đáp án — bổ sung, không đổi field cũ.
- FE `AdminExamSetView.jsx`: hiển thị `chain` của câu hỏi và đáp án nhiều phần.
- BE: 202 test pass, build pass, lint bằng baseline HEAD. FE: ESLint sạch, build pass.
