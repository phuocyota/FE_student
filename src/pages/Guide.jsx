import React, { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { guideSectionPath } from "../config/guideRoutes";
import { GOLDEN_BELL_QUESTION_SECONDS } from "../utils/goldenBellAnswerReveal";

const teacherSteps = [
  {
    heading: "Chuẩn bị phòng thi",
    content: (
      <>
        <p>Đăng nhập bằng tài khoản giáo viên. Chọn <strong>Đề thi</strong>, rồi bấm <strong>Tạo phòng mới</strong>.</p>
        <p>Gửi mã phòng hoặc sao chép đường dẫn tham gia cho học sinh. Bấm <strong>Mở sân thi đấu</strong> và đưa thẻ vừa mở lên máy chiếu.</p>
      </>
    ),
  },
  {
    heading: "Phát câu dễ hoặc câu khó",
    content: (
      <>
        <p>Bấm <strong>Câu dễ</strong> hoặc <strong>Câu khó</strong> để lấy ngẫu nhiên một câu đúng độ khó đã chọn từ các câu chưa dùng trong lượt thi.</p>
        <p>Mỗi câu có <strong>{GOLDEN_BELL_QUESTION_SECONDS} giây</strong> trả lời. Khu điều khiển hiển thị độ khó của câu hiện tại và số giây còn lại.</p>
        <p>Mở đầu bằng vài câu dễ để học sinh làm quen và tránh bị loại hàng loạt. Khi còn nhiều thí sinh, tăng dần số câu khó và xen kẽ câu dễ theo diễn biến của phòng.</p>
      </>
    ),
  },
  {
    heading: "Công bố đáp án",
    content: (
      <>
        <p>Học sinh có thể đổi đáp án trước khi hết giờ nếu câu hỏi vẫn mở. Bấm <strong>Hiện đáp án</strong> để đóng lượt trả lời và chiếu đáp án đúng cùng kết quả qua câu hoặc bị loại.</p>
        <p>Sau khi công bố đáp án, chọn độ khó để phát câu tiếp theo.</p>
      </>
    ),
  },
  {
    heading: "Xử lý khi hết câu",
    content: (
      <>
        <p>Khi một loại hết câu, phòng báo <strong>“Đã hết câu dễ trong ngân hàng”</strong> hoặc <strong>“Đã hết câu khó trong ngân hàng”</strong>. Chỉ nút của loại đã hết bị khóa. Loại còn câu vẫn dùng được.</p>
        <p>
          Nếu đề chưa có câu nào gắn <strong>Khó</strong>, lần bấm <strong>Câu khó</strong> đầu tiên sẽ báo hết.
          Hãy nhờ quản trị viên <Link to={guideSectionPath("admin")} replace className="rounded-sm font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2">gắn độ khó cho câu hỏi</Link>.
        </p>
      </>
    ),
  },
  {
    heading: "Hồi sinh, đặt lại và kết thúc",
    content: (
      <>
        <p><strong>Hồi sinh</strong> cho phép thí sinh bị loại chơi lại từ câu kế tiếp. <strong>Reset phòng</strong> đặt lại lượt thi và danh sách câu đã dùng.</p>
        <p>Bấm <strong>Xếp hạng</strong> để xem thứ hạng. Khi muốn dừng lượt thi, bấm <strong>Kết thúc phòng</strong> và xác nhận để đóng phòng và mở bảng xếp hạng.</p>
      </>
    ),
  },
  {
    heading: "Kiểm tra trước giờ thi",
    content: (
      <p>Giữ kết nối mạng ổn định trên máy giáo viên. Nếu học sinh hoặc máy chiếu đã mở trang trước khi hệ thống cập nhật, hãy tải lại trang (phím <kbd>F5</kbd> trên máy tính).</p>
    ),
  },
];

const adminSteps = [
  {
    heading: "Mở đề Rung chuông vàng",
    content: (
      <p>Vào <strong>Trang quản trị</strong> và đăng nhập. Mở <strong>Tất cả đề thi</strong>, bấm <strong>Xem</strong> ở bộ đề Rung chuông vàng rồi chọn đúng đề con cần chỉnh.</p>
    ),
  },
  {
    heading: "Chọn Dễ hoặc Khó cho từng câu",
    content: (
      <>
        <p>Tìm cặp nút <strong>Dễ</strong> và <strong>Khó</strong> cạnh số thứ tự câu. Độ khó được lưu riêng cho từng câu hỏi. Câu chưa được gắn độ khó mặc định là <strong>Dễ</strong>.</p>
        <p><strong>Dễ</strong> phù hợp với kiến thức quen thuộc hoặc bài cần một bước suy luận. <strong>Khó</strong> phù hợp với câu cần kết hợp kiến thức hoặc suy luận qua nhiều bước. Cân nhắc trình độ của học sinh dự thi.</p>
      </>
    ),
  },
  {
    heading: "Kiểm tra kết quả lưu",
    content: (
      <p>Bấm <strong>Dễ</strong> hoặc <strong>Khó</strong> để lưu ngay. Nếu lưu lỗi, cặp nút trở về lựa chọn trước đó và hiện thông báo màu đỏ. Tải lại trang (phím <kbd>F5</kbd> trên máy tính), mở lại đề con và kiểm tra nhãn đã lưu.</p>
    ),
  },
  {
    heading: "Kiểm tra độ khó sau khi tải đề PDF",
    content: (
      <>
        <p><strong>Tải đề PDF (ghi đè)</strong> thay các câu cũ bằng câu mới. Hãy gắn lại mức độ khó cho các câu cần dùng làm câu khó.</p>
        <p><strong>Tải đề PDF (thêm câu)</strong> giữ các câu hiện có. Câu mới mặc định là <strong>Dễ</strong>.</p>
      </>
    ),
  },
];

const sections = {
  "giao-vien": {
    label: "Giáo viên – điều khiển câu dễ/khó",
    title: "Hướng dẫn giáo viên điều khiển phòng Rung chuông vàng",
    backTo: "/teacher",
    steps: teacherSteps,
  },
  admin: {
    label: "Admin – gắn độ khó",
    title: "Hướng dẫn gắn độ khó cho câu hỏi Rung chuông vàng",
    backTo: "/admin",
    steps: adminSteps,
  },
};

export default function Guide() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const section = searchParams.get("muc") === "admin" ? "admin" : "giao-vien";
  const { title, backTo, steps } = sections[section];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [section]);

  const goBack = () => {
    // BrowserRouter bắt đầu idx từ 0 khi vào app từ bên ngoài.
    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }
    navigate(backTo, { replace: true });
  };

  return (
    <article className="min-h-screen bg-emerald-50/60 text-slate-900">
      <title>{title}</title>
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md text-sm font-semibold text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          <ArrowLeft aria-hidden="true" className="shrink-0" size={16} />
          Quay lại
        </button>
        <nav aria-label="Mục hướng dẫn" className="my-4 grid grid-cols-2 gap-1 rounded-xl border border-emerald-100 bg-white p-1">
          {Object.entries(sections).map(([key, { label }]) => (
            <Link
              key={key}
              to={guideSectionPath(key)}
              replace
              aria-current={key === section ? "page" : undefined}
              className={`flex min-h-11 items-center justify-center rounded-lg px-2 py-2 text-center text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                key === section ? "bg-emerald-800 text-white" : "text-emerald-800 hover:bg-emerald-50"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <h1 className="mb-6 text-2xl font-bold tracking-tight text-emerald-950 sm:text-4xl">
          {title}
        </h1>
        <ol className="list-decimal space-y-3 ps-6 marker:font-bold marker:text-emerald-800 sm:ps-8">
          {steps.map(({ heading, content }) => (
            <li key={heading} className="rounded-xl border border-emerald-100 bg-white p-4 sm:p-5">
              <h2 className="text-lg font-bold text-emerald-950">{heading}</h2>
              <div className="mt-2 space-y-2 leading-relaxed text-slate-700">{content}</div>
            </li>
          ))}
        </ol>
      </div>
    </article>
  );
}
