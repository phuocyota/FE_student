import { apiRequest, fetch, parseResponse } from "./client";
import { API } from "./endpoint";
import { normalizeAdminPagination } from "../utils/adminPagination";
import { ADMIN_TOKEN_KEY } from "../utils/adminSession";

const request = async (path, options) => {
  try {
    const response = await apiRequest(path, options);
    if (response?.success === false) {
      throw new Error(response.message || "Yêu cầu không thành công.");
    }
    return response;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Không thể kết nối với máy chủ.");
    }
    if (error instanceof SyntaxError || error.message === "Request failed") {
      throw new Error("Máy chủ không trả về phản hồi hợp lệ.");
    }
    throw error;
  }
};

export const loginAdmin = async ({ username, password, deviceId }) => {
  const response = await request(API.AUTH.LOGIN_ADMIN, {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({ username, password, deviceId }),
  });
  return response?.data;
};

const adminRequest = (path, options) => request(path, {
  ...options,
  token: localStorage.getItem(ADMIN_TOKEN_KEY),
});

const createResourceApi = (path) => ({
  async list({ page = 1, size = 10, search = "", zoneId = "", signal } = {}) {
    const query = new URLSearchParams({ page, size });
    if (search) query.set("search", search);
    if (zoneId) query.set("zoneId", zoneId);
    const response = await adminRequest(`${path}?${query}`, { signal });
    return normalizeAdminPagination(response);
  },
  create: (values) => adminRequest(path, { method: "POST", body: JSON.stringify(values) }),
  update: (id, values) => adminRequest(`${path}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(values),
  }),
  remove: (id) => adminRequest(`${path}/${encodeURIComponent(id)}`, { method: "DELETE" }),
});

export const adminZones = createResourceApi(API.ADMIN.ZONE);
export const adminSchools = createResourceApi(API.ADMIN.SCHOOL);

export const listAdminZoneOptions = async (signal) => {
  const zones = [];
  let page = 1;
  let result;
  do {
    result = await adminZones.list({ page, size: 100, signal });
    zones.push(...result.rows);
    page += 1;
  } while (page <= result.pageCount);

  return zones.sort((first, second) => first.name.localeCompare(second.name, "vi"));
};

export const listAdminSubjectOptions = async (signal) => {
  const subjects = [];
  let page = 1;
  let result;
  do {
    const query = new URLSearchParams({ page, size: 100 });
    const response = await adminRequest(`${API.ADMIN.SUBJECT}?${query}`, { signal });
    result = normalizeAdminPagination(response);
    subjects.push(...result.rows);
    page += 1;
  } while (page <= result.pageCount);

  return subjects;
};

export const listAdminSchoolClasses = async (schoolId, signal) => {
  const query = new URLSearchParams({ schoolId });
  const response = await adminRequest(`${API.ADMIN.SCHOOL_CLASS_SUBJECTS}?${query}`, { signal });
  const classes = response?.data;
  if (!Array.isArray(classes) || classes.some((record) => !Array.isArray(record?.subjects))) {
    throw new Error("Dữ liệu danh sách lớp từ máy chủ không hợp lệ.");
  }
  return classes;
};

export const updateAdminClassSubjects = async (id, subjectIds, signal) => {
  const response = await adminRequest(API.ADMIN.CLASS_SUBJECTS(id), {
    method: "PUT",
    body: JSON.stringify({ subjectIds }),
    signal,
  });
  const record = response?.data;
  if (record?.id !== id || !Array.isArray(record.subjects)) {
    throw new Error("Dữ liệu lớp sau khi lưu không hợp lệ.");
  }
  return record;
};

// Lấy toàn bộ bộ đề (duyệt hết các trang) để tìm đề chưa phân loại
export const listAllAdminExamSets = async (signal) => {
  const examSets = [];
  let page = 1;
  let result;
  do {
    const query = new URLSearchParams({ page, size: 100 });
    const response = await adminRequest(`${API.ADMIN.EXAM_SET}?${query}`, { signal });
    result = normalizeAdminPagination(response);
    examSets.push(...result.rows);
    page += 1;
  } while (page <= result.pageCount);

  return examSets;
};

// Chi tiết bộ đề (thông tin chung + danh sách đề con) cho trang admin
export const getAdminExamSetDetail = async (id, signal) => {
  const response = await adminRequest(API.ADMIN.EXAM_SET_DETAIL(id), { signal });
  return response?.data;
};

// Toàn bộ câu hỏi, đáp án của một đề con (question bank)
export const getAdminQuestionBankQuestions = async (id, signal) => {
  const response = await adminRequest(API.ADMIN.QUESTION_BANK_QUESTIONS(id), { signal });
  return response?.data;
};

export const updateAdminQuestionDifficulty = (id, difficulty) =>
  adminRequest(API.ADMIN.QUESTION_DETAIL(id), {
    method: "PATCH",
    body: JSON.stringify({ difficulty }),
  });

export const updateAdminQuestionContent = (id, content) =>
  adminRequest(API.ADMIN.QUESTION_DETAIL(id), {
    method: "PATCH",
    body: JSON.stringify({ content }),
  });

export const updateAdminAnswerContent = (id, content) =>
  adminRequest(API.ADMIN.ANSWER_DETAIL(id), {
    method: "PATCH",
    body: JSON.stringify({ content }),
  });

export const updateAdminAnswerCorrect = (id, isCorrect) =>
  adminRequest(API.ADMIN.ANSWER_DETAIL(id), {
    method: "PATCH",
    body: JSON.stringify({ isCorrect }),
  });

// Xoá toàn bộ câu hỏi, đáp án, phần của một đề (đề vẫn nằm trong bộ đề)
export const removeAdminQuestionBankResource = (id) =>
  adminRequest(API.ADMIN.QUESTION_BANK_RESOURCE(id), { method: "DELETE" });

// Import đề từ PDF. replace = false: THÊM câu mới; replace = true: GHI ĐÈ toàn bộ câu cũ
export const importAdminQuestionBankPdf = async (id, file, { replace = false } = {}) => {
  const formData = new FormData();
  formData.append("file", file);
  try {
    const response = await fetch(
      replace ? API.ADMIN.QUESTION_BANK_IMPORT_PDF_REPLACE(id) : API.ADMIN.QUESTION_BANK_IMPORT_PDF(id),
      { method: "POST", body: formData },
      localStorage.getItem(ADMIN_TOKEN_KEY),
    );
    const payload = await parseResponse(response);
    if (payload?.success === false) {
      throw new Error(payload.message || "Import đề không thành công.");
    }
    return payload?.data;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Không thể kết nối với máy chủ.");
    }
    throw error;
  }
};
