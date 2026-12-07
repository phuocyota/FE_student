# Báo cáo triển khai FE-1 — Phóng to sân thi đấu Rung chuông vàng

Nhánh `feat/golden-bell-feedback`. Phạm vi triển khai là giao diện sân thi đấu Golden Bell. Logic đếm giờ, room state, Socket.IO và công bố đáp án tiếp tục dùng các luồng hiện có. Các trang học sinh và giáo viên giữ nguyên. Worktree thiếu `CLAUDE.md` và `SESSION_SUMMARY.md`, nên đã đọc hai tài liệu từ checkout `../FE_student`.

## File thay đổi

- `src/pages/GoldenBellArena.jsx` đưa đồng hồ vào khối riêng, giữ “Câu hiện tại” và “Cứu trợ”, cập nhật trạng thái cảnh báo khi đồng hồ còn tối đa 5 giây. Arena đo chiều cao khả dụng trên route phòng thi bằng `ResizeObserver` và tính lại khi đổi nội dung, đổi kích thước, tải ảnh hoặc công bố đáp án.
- `src/pages/GoldenBellArena.css` đặt cỡ chuẩn cho đồng hồ, câu hỏi và đáp án lần lượt là `clamp(56px, 6vw, 120px)`, `clamp(30px, 3vw, 56px)` và `clamp(26px, 2.2vw, 42px)`. Tăng padding và kích thước ảnh ở mức chuẩn. Khi nội dung dài, bố cục dành thêm chiều ngang cho câu hỏi và giảm đồng thời cỡ chữ, ảnh và khoảng cách đến mức vừa khung nếu có thể. Nội dung vượt sức chứa ở cỡ tối thiểu vẫn hiển thị theo luồng trang. Hiệu ứng cảnh báo tôn trọng `prefers-reduced-motion`.
- `.ai/features/2026-12-07-golden-bell-feedback/IMPLEMENTATION_REPORT.md` ghi phạm vi và kết quả kiểm tra.

Preview sân thi đấu ở `/review` dùng chung component nên nhận kiểu chữ và đồng hồ mới. Cơ chế ép theo chiều cao viewport chỉ áp dụng cho câu hỏi đang hiển thị trên route phòng thi `/golden-bell-arena/:id` ở desktop.

## Kết quả kiểm tra

| Lệnh | Kết quả |
| --- | --- |
| `npx eslint src/pages/GoldenBellArena.jsx` | PASS, exit 0. |
| `npm run build -- --configLoader runner --config .playwright-mcp/vite.config.mjs` | PASS, exit 0, 2.503 module. Vite có cảnh báo dependency `use client` và bundle lớn hơn 500 kB. Dùng cấu hình tạm kế thừa `vite.config.js` với `cacheDir: ".playwright-mcp/vite-cache"` để mọi ghi cache nằm trong worktree thay vì đi qua symlink `node_modules`. |
| `node --test tests/*.test.js` | PASS, 65/65 test, 0 fail, 0 skipped. |
| `git diff --check` | PASS. |
| `npm run dev -- --configLoader runner --config .playwright-mcp/vite.config.mjs --host 127.0.0.1 --port 5186 --strictPort` | FAIL, sandbox trả `listen EPERM: operation not permitted 127.0.0.1:5186`. |
| `node tests/goldenBellArena.layout.mjs` | Chưa chạy, 0 kịch bản đã xác nhận. Dev server bị chặn và thử khởi động Chromium riêng qua Playwright cũng bị sandbox từ chối ở bước Mach port. |

Chưa xác nhận bằng trình duyệt tiêu chí câu dài và bốn đáp án vừa khung ở 1920×1080 và 1366×768. Assertion câu dài trong script hiện có vẫn kỳ vọng trang cuộn theo hành vi cũ.

Không có commit, push hoặc deploy.

## FE-2 — Phát câu theo độ khó và gắn nhãn admin

- `src/api/questionBank.js` nhận tùy chọn `{ difficulty }` và thêm query khi có giá trị. `ExamRandom` tiếp tục gọi API theo chữ ký cũ.
- `src/pages/TeacherGoldenBell.jsx` có nút **Câu dễ** và **Câu khó**, spinner trên nút đang gửi yêu cầu và nhãn độ khó của câu hiện tại. Mỗi lần lấy câu gửi đầy đủ danh sách câu đã dùng và độ khó đã chọn. Khi API trả 404, giao diện báo hết câu và chỉ khóa loại vừa chọn cho phiên phòng hiện tại. Reset phòng thành công xóa trạng thái hết câu.
- `src/api/endpoint.js` và `src/api/admin.js` bổ sung PATCH `/question/:id` qua `adminRequest` với token admin.
- `src/pages/admin/AdminExamSetView.jsx` thêm bộ chọn Dễ/Khó cạnh type và điểm. Câu thiếu `difficulty` hiển thị Dễ. Bộ chọn cập nhật lạc quan, khóa trong lúc lưu và khôi phục giá trị trước đó kèm thông báo tại câu nếu PATCH lỗi.

Đã bỏ vòng thử lại 80 lần trên trang giáo viên. Controller hỗ trợ gửi đồng thời độ khó và toàn bộ danh sách câu đã dùng. `totalQuestions` đếm chung cả hai loại nên không thể xác định còn câu của độ khó đang chọn. Với truy vấn đầy đủ, 404 là tín hiệu để khóa đúng nút.

## FE-3 — Server chấm đáp án, revision và đồng hồ

- `src/api/goldenBell.js` gửi `golden-bell:answer` với timeout 8 giây, xác thực ACK trả về đúng học sinh và ánh xạ lỗi sang tiếng Việt.
- `src/pages/GoldenBellExam.jsx` dùng ACK và room-state để cập nhật đáp án. Trong lúc chờ, giao diện đánh dấu đáp án đang gửi và khóa chọn tiếp. Nếu gửi lỗi, giao diện bỏ lựa chọn đang gửi, hiển thị lỗi và giữ đáp án trước đó nếu server đã xác nhận. ACK cũ hoặc thuộc câu trước không ghi đè trạng thái hiện tại. Tablet chỉ gửi payload của một đáp án. Hàm chấm điểm cũ và test cũ được giữ lại.
- `src/pages/TeacherGoldenBell.jsx` áp dụng room từ ACK sync thành công và từ lỗi `Stale room state`; các lỗi sync khác hiển thị toast. Luồng phát câu dùng `questionStartedAt` của server. Cập nhật phòng, gồm cả ACK join và hồi sinh, đều kiểm tra revision.
- `src/pages/GoldenBellArena.jsx` dùng revision và đồng hồ server trong luồng nhận phòng. Khối đồng hồ lớn, cảnh báo còn 5 giây và cơ chế tự co nội dung của FE-1 vẫn có trong Arena. `GoldenBellArena.css` thuộc FE-1.
- `src/utils/goldenBellRoomSync.js` và `src/hooks/useGoldenBellClock.js` dùng chung quy tắc kiểm tra phiên phòng, tính offset và đếm ngược. Snapshot thiếu revision được coi là 0. Offset lấy từ dữ liệu socket mới, tránh dùng lại timestamp cũ đọc từ cache làm mẫu giờ.
- `src/hooks/useGoldenBellRankingRoom.js`, `src/components/GoldenBellRanking/RankingRoom.jsx`, `src/pages/GoldenBellRanking.jsx` và `src/utils/goldenBellRanking.js` kiểm tra revision, dùng offset cho thời hạn chỉnh hạng và chuyển offset khi mở xếp hạng từ trang giáo viên. Nếu mở trực tiếp một phòng đã kết thúc mà server trả lại snapshot lưu tại thời điểm kết thúc, bộ đếm dùng giờ máy cho tới khi có mẫu giờ trực tiếp hoặc offset từ trang giáo viên.
- `tests/goldenBellRoomSync.test.js` thêm 8 test cho stale revision, phòng mới dùng lại mã, revision bị thiếu, clock skew, điều kiện dừng đồng hồ và ACK đáp án.
- `.ai/features/2026-12-07-golden-bell-feedback/IMPLEMENTATION_REPORT.md` ghi kết quả FE-2 và FE-3 vào báo cáo hiện có. Worktree thiếu `CLAUDE.md` và `SESSION_SUMMARY.md`; đã đọc bản trong checkout gốc `../FE_student`.

### Kết quả kiểm tra FE-2 và FE-3

| Lệnh | Kết quả |
| --- | --- |
| `node --test tests/*.test.js` | PASS, 73/73 test, 0 fail, 0 skipped. |
| ESLint cho 15 file JS/JSX thay đổi, lệnh bên dưới | PASS, exit 0. Lần chạy trong khi triển khai phát hiện hai lỗi React Hooks; đã sửa và chạy lại. |
| `npm run build` | FAIL, exit 1. Sandbox trả EPERM khi Vite ghi cấu hình bundle vào `node_modules/.vite-temp` qua symlink. |
| Build Vite bằng JS API và `configLoader: "runner"`, lệnh bên dưới | PASS, exit 0, 2.505 module. Vite cảnh báo về directive `use client`, chunk lớn hơn 500 kB và thư mục output ngoài project root. Cache và output nằm trong `/private/tmp`. |
| `git diff --check` | PASS. |

```sh
npx eslint src/api/{admin,endpoint,goldenBell,questionBank}.js src/hooks/{useGoldenBellClock,useGoldenBellRankingRoom}.js src/pages/{GoldenBellArena,GoldenBellExam,GoldenBellRanking,TeacherGoldenBell}.jsx src/pages/admin/AdminExamSetView.jsx src/components/GoldenBellRanking/RankingRoom.jsx src/utils/{goldenBellRanking,goldenBellRoomSync}.js tests/goldenBellRoomSync.test.js

node --input-type=module -e 'import { mkdtemp } from "node:fs/promises"; import { join } from "node:path"; import { build } from "vite"; const directory = await mkdtemp("/private/tmp/golden-bell-fe-build-"); await build({ configLoader: "runner", cacheDir: join(directory, "cache"), build: { outDir: join(directory, "dist") } });'
```

Chưa chạy kiểm thử trình duyệt với backend thật cho PATCH admin, phát 10 câu khó, nhiều tablet trả lời đồng thời hoặc độ lệch đồng hồ trên thiết bị thật. Không có commit, push hoặc deploy. Không tạo cấu hình tạm trong worktree và không thay đổi symlink `node_modules`.

## FE-4 — Hướng dẫn sử dụng Rung chuông vàng

| File | Thay đổi |
| --- | --- |
| `src/App.jsx` | Khai báo hai route tĩnh công khai `/teacher/huong-dan` và `/admin/huong-dan`, theo quy tắc ẩn header chung hiện có. |
| `src/components/guide/GuideLayout.jsx` | Bố cục xanh lá dùng chung theo RULE-001, danh sách đánh số và nút quay lại. Hai trang liên kết qua lại. |
| `src/components/guide/GuideLink.jsx` | Dùng chung kiểu liên kết và biểu tượng `BookOpen`. Liên kết từ màn giáo viên mở thẻ mới với `target="_blank"` và `rel="noopener"`. |
| `src/pages/TeacherGuide.jsx` | Sáu bước điều khiển phòng, trọng tâm là chọn Câu dễ hoặc Câu khó, xử lý khi hết câu và công bố đáp án. Thời lượng lấy từ `GOLDEN_BELL_QUESTION_SECONDS`. |
| `src/pages/admin/AdminGuide.jsx` | Bốn bước mở đề, gắn độ khó từng câu, kiểm tra lưu và xử lý sau khi tải đề PDF. |
| `src/pages/TeacherGoldenBell.jsx` | Đặt “Hướng dẫn” gần “Xếp hạng”, gần “Đăng xuất”, dưới biểu mẫu đăng nhập và tại màn đang tải đề. Header có liên kết trước khi tạo phòng. |
| `src/pages/admin/AdminDashboard.jsx` | Đặt “Hướng dẫn gắn độ khó” ở header. |
| `src/pages/admin/AdminExamSetView.jsx` | Đặt “Hướng dẫn gắn độ khó” cạnh “Quay lại trang quản trị”. |

Đã đọc `CLAUDE.md` từ checkout `../FE_student` vì bản worktree thiếu file này. Nội dung đối chiếu với `TeacherGoldenBell.jsx`, `GoldenBellArena.jsx`, `GoldenBellExam.jsx`, `AdminExamSetView.jsx` và `DESIGN.md`.

### Kết quả kiểm tra FE-4

| Lệnh hoặc kiểm tra | Kết quả |
| --- | --- |
| `node --test tests/*.test.js` | PASS, 73/73 test, 0 fail, 0 skipped. |
| ESLint cho 8 file JS/JSX thay đổi, lệnh bên dưới | PASS, exit 0. |
| React Router `matchRoutes` và render `App` bằng `MemoryRouter` với storage giả lập | PASS. `/teacher/huong-dan` chọn route tĩnh, `/teacher/ngan-hang-mau` chọn `/teacher/:id`. Hai hướng dẫn hiển thị khi chưa đăng nhập, đủ bước và liên kết quay lại, liên kết chéo. Xác nhận thuộc tính mở thẻ mới trên các màn giáo viên và liên kết ở cả hai component quản trị. |
| `npm run build` | FAIL, exit 1. Sandbox trả `EPERM` khi Vite ghi file cấu hình vào `node_modules/.vite-temp` qua symlink. |
| Build Vite bằng JS API với `configLoader: "runner"`, lệnh bên dưới | PASS, exit 0, 2.509 module. Cache và đầu ra nằm trong `/private/tmp`. Vite cảnh báo về directive `use client`, chunk lớn hơn 500 kB và thư mục đầu ra ngoài project root. |
| Playwright trên Chrome cục bộ | Chrome thoát với `SIGABRT` lúc khởi động. Chưa xác nhận bố cục bằng trình duyệt ở 1366×768 và 375×812. |
| `git diff --check` | PASS. |

```sh
npx eslint src/App.jsx src/components/guide/{GuideLayout,GuideLink}.jsx src/pages/{TeacherGoldenBell,TeacherGuide}.jsx src/pages/admin/{AdminDashboard,AdminExamSetView,AdminGuide}.jsx

node --input-type=module -e 'import { mkdtemp } from "node:fs/promises"; import { join } from "node:path"; import { build } from "vite"; const directory = await mkdtemp("/private/tmp/golden-bell-fe4-build-"); await build({ configLoader: "runner", cacheDir: join(directory, "cache"), build: { outDir: join(directory, "dist") } });'
```

Không sửa backend, thay đổi symlink `node_modules`, tạo cấu hình tạm trong worktree, commit, push hoặc deploy.

## FE-5 — Một trang hướng dẫn Rung chuông vàng

| File | Thay đổi |
| --- | --- |
| `src/pages/Guide.jsx` | Trang dùng chung với hai mục “Giáo viên – điều khiển câu dễ/khó” và “Admin – gắn độ khó”. Giữ nguyên 6 bước giáo viên và 4 bước admin. Mục mặc định là giáo viên khi thiếu `muc` hoặc giá trị không hợp lệ. |
| `src/config/guideRoutes.js` | Khai báo đường dẫn chung và hàm tạo URL cho từng mục để route, redirect và liên kết dùng cùng định dạng. |
| `src/App.jsx` | Đăng ký route công khai `/huong-dan`, ẩn Header chung và chuyển hai URL cũ sang đúng mục bằng `Navigate replace`. |
| `src/components/guide/GuideLink.jsx` | Nhận mục đích đến và mở trong cùng tab. |
| `src/pages/TeacherGoldenBell.jsx` | Cả bốn liên kết “Hướng dẫn” trỏ đến mục giáo viên. |
| `src/pages/admin/AdminDashboard.jsx`, `src/pages/admin/AdminExamSetView.jsx` | Liên kết “Hướng dẫn gắn độ khó” trỏ đến mục admin. |
| `src/components/guide/GuideLayout.jsx`, `src/pages/TeacherGuide.jsx`, `src/pages/admin/AdminGuide.jsx` | Xóa sau khi gộp bố cục và nội dung vào trang chung theo RULE-001. |

Đổi mục bằng thanh đầu trang hoặc liên kết “gắn độ khó cho câu hỏi” cập nhật query bằng `replace`. Nút Quay lại dùng `navigate(-1)` khi chỉ số lịch sử của BrowserRouter lớn hơn 0. Khi vào trực tiếp, nút chuyển về `/teacher` hoặc `/admin` theo mục đang chọn.

### Kết quả kiểm tra FE-5

| Lệnh hoặc kiểm tra | Kết quả |
| --- | --- |
| `node --test tests/*.test.js` | PASS, 73/73 test, 0 fail, 0 skipped. |
| ESLint cho 7 file JS/JSX thêm hoặc sửa, lệnh bên dưới | PASS, exit 0. |
| Đối chiếu các bước với `050d4b2` | PASS. Nội dung hai danh sách khớp nguyên văn, với đích liên kết trong bước xử lý hết câu đổi sang mục admin. |
| Kiểm tra bundle production với BrowserRouter trong jsdom | PASS, 8 kịch bản. Kiểm tra mặc định, query không hợp lệ, hai redirect, đổi mục và liên kết trong bài, Header, fallback theo mục, mở cùng tab và quay lại đúng URL ở màn đăng nhập giáo viên, dashboard admin và chi tiết bộ đề admin. Dữ liệu admin được giả lập cục bộ. |
| `npm run build` | FAIL, exit 1. Sandbox trả `EPERM` khi Vite mở file cấu hình bundle trong `node_modules/.vite-temp` qua symlink. |
| Build Vite bằng JS API với `configLoader: "runner"`, lệnh bên dưới | PASS, exit 0, 2.508 module. Cache và đầu ra nằm trong `/private/tmp`. Vite cảnh báo về directive `use client`, chunk lớn hơn 500 kB và thư mục đầu ra ngoài project root. |
| Playwright với Chrome cục bộ | Chrome thoát với `SIGABRT` khi khởi động. Chưa xác minh bố cục trên trình duyệt hoặc luồng vào lại phòng thi đang chạy với backend thật. |
| `git diff --check` | PASS. |

```sh
npx eslint src/App.jsx src/config/guideRoutes.js src/components/guide/GuideLink.jsx src/pages/{Guide,TeacherGoldenBell}.jsx src/pages/admin/{AdminDashboard,AdminExamSetView}.jsx

node --input-type=module -e 'import { mkdtemp } from "node:fs/promises"; import { join } from "node:path"; import { build } from "vite"; const directory = await mkdtemp("/private/tmp/golden-bell-fe5-build-"); await build({ configLoader: "runner", cacheDir: join(directory, "cache"), build: { outDir: join(directory, "dist") } });'
```

## FE-6 — Hiển thị hướng dẫn theo mục được mở

`/huong-dan?muc=giao-vien` hiển thị 6 bước giáo viên, `?muc=admin` hiển thị 4 bước admin. Khi thiếu `muc` hoặc giá trị khác, trang mặc định hiển thị mục giáo viên. Đã bỏ thanh chuyển mục và đổi câu “Hãy nhờ quản trị viên gắn độ khó cho câu hỏi.” thành văn bản thường. Giữ nội dung các bước, nút Quay lại, redirect URL cũ và các `GuideLink` từ teacher/admin.

| Lệnh hoặc kiểm tra | Kết quả |
| --- | --- |
| `node --test tests/*.test.js` | PASS, 73/73. |
| `npx eslint src/pages/Guide.jsx src/App.jsx src/config/guideRoutes.js src/components/guide` | PASS, exit 0. |
| Render `Guide` với React Router `MemoryRouter` | PASS, 4 trường hợp (giáo viên, admin, thiếu `muc`, giá trị khác). Mỗi trường hợp có đúng số bước, nút Quay lại và không có tab hoặc liên kết chéo. |
| `npm run build` | Sandbox chặn ghi vào `node_modules/.vite-temp` qua symlink, lỗi `EPERM`. |
| Build bằng Vite JS API với `configLoader: "runner"` | PASS, 2.508 module. Dùng cấu hình repo, đặt cache và đầu ra trong `/private/tmp`. Vite báo cảnh báo `use client`, kích thước chunk và thư mục đầu ra ngoài project root. |
| `git diff --check` | PASS. |
