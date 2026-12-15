export const reviveGoldenBellStudentOnServer = (socket, room, studentId, { timeoutMs = 8000 } = {}) => {
  const revivalErrors = {
    "Teacher authentication is required": "Phiên đăng nhập giáo viên không hợp lệ. Vui lòng đăng nhập lại.",
    "Join the room before reviving a student": "Vui lòng kết nối lại phòng trước khi hồi sinh học sinh.",
    "Room not found": "Không tìm thấy phòng thi.",
    "Room expired": "Phòng đã hết hạn, không thể hồi sinh học sinh.",
    "Room has ended": "Phòng đã kết thúc, không thể hồi sinh học sinh.",
    "Student not found": "Không tìm thấy học sinh trong phòng.",
    "Only eliminated students can be revived": "Chỉ có thể hồi sinh học sinh đang bị loại.",
  };
  if (!socket?.connected) return Promise.reject(new Error("Cần kết nối phòng để hồi sinh thí sinh."));
  const roomId = room?.roomId || room?.code;
  if (!roomId || !studentId) return Promise.reject(new Error("Thiếu mã phòng hoặc học sinh cần hồi sinh."));

  return new Promise((resolve, reject) => {
    socket.timeout(timeoutMs).emit("golden-bell:revive-student", { roomId, studentId }, (error, response) => {
      if (error) {
        reject(new Error("Chưa nhận được xác nhận hồi sinh từ máy chủ. Vui lòng kiểm tra lại trạng thái phòng."));
        return;
      }
      const student = response?.room?.students?.find((item) => item.id === studentId);
      if (!response?.ok || (response.room?.roomId || response.room?.code) !== roomId || !student || student.status !== "active" ||
          student.resumeFromQuestionNo !== (response.room.questionNo || 0) + 1) {
        reject(new Error(revivalErrors[response?.message] || response?.message || "Máy chủ chưa xác nhận hồi sinh học sinh."));
        return;
      }
      resolve(response.room);
    });
  });
};

const answerErrors = {
  "Room not found": "Không tìm thấy phòng thi.",
  "Room expired": "Phòng thi đã hết hạn.",
  "Room has ended": "Phòng thi đã kết thúc.",
  "Question mismatch": "Câu hỏi đã thay đổi. Vui lòng chọn đáp án cho câu hiện tại.",
  "Question closed": "Đã hết thời gian trả lời câu hỏi này.",
  "Question not started": "Chờ giáo viên bắt đầu tính giờ.",
  "Student not found": "Không tìm thấy học sinh trong phòng.",
  "Student eliminated": "Bạn đã bị loại và không thể tiếp tục trả lời.",
  "Waiting after revival": "Bạn đã được hồi sinh. Chờ giáo viên phát câu hỏi kế tiếp.",
  "Already answered": "Bạn đã chốt đáp án cho câu này.",
  "Invalid answer": "Đáp án không hợp lệ.",
  "Invalid answer payload": "Thông tin gửi đáp án không hợp lệ.",
  "Join the room before answering": "Vui lòng kết nối lại phòng trước khi trả lời.",
};

export const submitGoldenBellAnswer = (
  socket,
  { roomId, studentId, questionNo, questionId, answerId },
  { timeoutMs = 8000 } = {},
) => {
  if (!socket?.connected) return Promise.reject(new Error("Chờ kết nối lại phòng thi trước khi trả lời."));

  return new Promise((resolve, reject) => {
    socket.timeout(timeoutMs).emit(
      "golden-bell:answer",
      { roomId, studentId, questionNo, questionId, answerId },
      (error, response) => {
        if (error) {
          reject(new Error("Chưa nhận được xác nhận từ máy chủ, vui lòng chọn lại."));
        } else if (response?.ok !== true || response.student?.id !== studentId) {
          reject(new Error(answerErrors[response?.message] || "Máy chủ chưa xác nhận đáp án."));
        } else {
          resolve(response);
        }
      },
    );
  });
};
