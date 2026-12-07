import React from "react";
import { Link } from "react-router-dom";
import GuideLayout from "../components/guide/GuideLayout";
import { GOLDEN_BELL_QUESTION_SECONDS } from "../utils/goldenBellAnswerReveal";

const steps = [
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
          Hãy nhờ quản trị viên <Link to="/admin/huong-dan" className="rounded-sm font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2">gắn độ khó cho câu hỏi</Link>.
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

export default function TeacherGuide() {
  return (
    <GuideLayout
      title="Hướng dẫn giáo viên điều khiển phòng Rung chuông vàng"
      backTo="/teacher"
      backLabel="Quay lại trang giáo viên"
      relatedTo="/admin/huong-dan"
      relatedLabel="Hướng dẫn gắn độ khó"
      steps={steps}
    />
  );
}
