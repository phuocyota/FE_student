import { apiRequest } from "./client";
import { API } from "./endpoint";

// Đã đăng nhập thì gửi token để BE trả đúng môn của lớp; mặc định lấy token học sinh
export const getGrades = (token) => {
  return apiRequest(API.GRADE.GET_ALL, {
    method: "GET",
    token,
  });
};

export const getExamSetDetail = (id) => {
  return apiRequest(API.EXAM_SET.DETAIL(id), {
    method: "GET",
  });
};

export const getPublicExamSetDetail = (id) => {
  return apiRequest(API.EXAM_SET.DETAIL(id), {
    method: "GET",
    skipAuth: true,
  });
};
