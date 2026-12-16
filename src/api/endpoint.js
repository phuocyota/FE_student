import { API_BASE_URL } from "./client";

export const API = {
  AUTH: {
    LOGIN_STUDENT: `${API_BASE_URL}/auth/login/student`,
    LOGIN_TEACHER: `${API_BASE_URL}/auth/login/teacher`,
    LOGIN_ADMIN: `${API_BASE_URL}/auth/login/admin`,
  },
  ADMIN: {
    ZONE: `${API_BASE_URL}/zone`,
    SCHOOL: `${API_BASE_URL}/school`,
    SUBJECT: `${API_BASE_URL}/subject`,
    SCHOOL_CLASS_SUBJECTS: `${API_BASE_URL}/student-group/subjects`,
    CLASS_SUBJECTS: (id) => `${API_BASE_URL}/student-group/${encodeURIComponent(id)}/subjects`,
    EXAM_SET: `${API_BASE_URL}/exam-set`,
    EXAM_SET_DETAIL: (id) => `${API_BASE_URL}/exam-set/${encodeURIComponent(id)}`,
    QUESTION_BANK_QUESTIONS: (id) => `${API_BASE_URL}/question-bank/${encodeURIComponent(id)}/questions`,
    QUESTION_DETAIL: (id) => `${API_BASE_URL}/question/${encodeURIComponent(id)}`,
    ANSWER_DETAIL: (id) => `${API_BASE_URL}/answer/${encodeURIComponent(id)}`,
    QUESTION_BANK_RESOURCE: (id) => `${API_BASE_URL}/question-bank/${encodeURIComponent(id)}/resource`,
    QUESTION_BANK_IMPORT_PDF: (id) => `${API_BASE_URL}/question-bank/${encodeURIComponent(id)}/import-pdf`,
    QUESTION_BANK_IMPORT_PDF_REPLACE: (id) => `${API_BASE_URL}/question-bank/${encodeURIComponent(id)}/import-pdf-replace`,
  },
  GRADE: {
    GET_ALL: `${API_BASE_URL}/grade?isGetAllDetail=true`,

  },
  EXAM_SET: {
    DETAIL: (id) => `${API_BASE_URL}/exam-set/${id}`,
    GET_BY_SUBJECT: (subjectId) =>
    `${API_BASE_URL}/exam-set?subjectId=${subjectId}`,

  

  },
  STUDENT: {
    UPLOAD_AVATAR: `${API_BASE_URL}/upload/single`,
    DETAIL: (id) => `${API_BASE_URL}/users/${id}`,
    UPDATE_AVATAR: (id) => `${API_BASE_URL}/users/${id}`,
    UPDATE_PROFILE: (id) => `${API_BASE_URL}/users/${id}`,
    ME: `${API_BASE_URL}/users/me`,
    CERTIFICATES: `${API_BASE_URL}/users/me/certificates`,
  },
  ATTEMPT: {
    START: `${API_BASE_URL}/attempt/start`,
    START_WITH_GROUP: `${API_BASE_URL}/attempt/start-with-group`,
    SUBMIT: (attemptId) => `${API_BASE_URL}/attempt/${attemptId}/end`,
    REVIEW: (attemptId) => `${API_BASE_URL}/attempt/${attemptId}/review`,
    EXAM_HISTORY: (fromDate, toDate) =>
      `${API_BASE_URL}/attempt/exam-history?fromDate=${fromDate}&toDate=${toDate}`,

     LIST: (questionBankId, examSetId, page = 1, size = 1000, status = "SUBMITTED") =>
  `${API_BASE_URL}/attempt?questionBankId=${questionBankId}&examSetId=${examSetId}&status=${status}&page=${page}&size=${size}`,
     MY_STATISTICS: `${API_BASE_URL}/attempt/my-statistics`,
  },
  PUBLIC_ATTEMPT: {
    START: `${API_BASE_URL}/public-attempt/start`,
    START_WITH_GROUP: `${API_BASE_URL}/public-attempt/start-with-group`,
    SUBMIT: (attemptId) =>
      `${API_BASE_URL}/public-attempt/${attemptId}/end`,
  },
  QUESTION_BANK: {
    LIST: `${API_BASE_URL}/question-bank`,
    DETAIL: (questionBankId) =>
      `${API_BASE_URL}/question-bank/${questionBankId}`,
    RANDOM: (questionBankId) =>
      `${API_BASE_URL}/question-bank/random/${questionBankId}`,
  },
  
};
