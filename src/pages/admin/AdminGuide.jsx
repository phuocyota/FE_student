import React from "react";
import GuideLayout from "../../components/guide/GuideLayout";

const steps = [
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

export default function AdminGuide() {
  return (
    <GuideLayout
      title="Hướng dẫn gắn độ khó cho câu hỏi Rung chuông vàng"
      backTo="/admin"
      backLabel="Quay lại trang quản trị"
      relatedTo="/teacher/huong-dan"
      relatedLabel="Hướng dẫn điều khiển phòng thi"
      steps={steps}
    />
  );
}
