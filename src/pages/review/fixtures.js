import avatarAsset from "../../assets/avatar.png";
import { placementQuestions } from "../../datas/placementTestData";
import { GOLDEN_BELL_QUESTION_SECONDS } from "../../utils/goldenBellAnswerReveal";

const avatar = new URL(avatarAsset, window.location.origin).href;

export const studentName = "Nguyễn Minh An";
export const teacherName = "Trần Thu Hà";
const schoolName = "Trường Tiểu học Minh Họa";
const className = "5A";
const date = "2026-03-10T09:00:00+07:00";

const questionBanks = [
  { id: "demo-bank", title: "Toán tư duy – Đề số 01", durationSeconds: 1200, totalQuestions: 4 },
  { id: "demo-bank-2", title: "Toán tư duy – Đề số 02", durationSeconds: 1200, totalQuestions: 4 },
];
const examSet = { id: "demo-set", title: "Bộ đề luyện tập Toán tư duy" };

export const subject = {
  id: "demo-math",
  name: "Toán tư duy",
  total: 2,
  examSets: [examSet, { id: "demo-set-2", title: "Bộ đề ôn tập cuối kỳ" }],
};
export const grades = [{
  grade: { id: "demo-grade", name: "Khối 5" },
  subjects: [subject, {
    id: "demo-english",
    name: "Tiếng Anh",
    total: 1,
    examSets: [{ id: "demo-english-set", title: "Bộ đề luyện tập Tiếng Anh" }],
  }],
}];

const history = [
  { attemptId: "demo-attempt", score: 8.5, total: 10, date, time: "14 phút 25 giây" },
  { attemptId: "demo-attempt-2", score: 7, total: 10, date: "2026-03-09T09:00:00+07:00", time: "17 phút 12 giây" },
];
export const examDetail = { examSetName: examSet.title, subjectName: subject.name, questionBanks, history };
export const dashboardRows = [2, 1, 3, 2].map((attemptCount, index) => ({
  date: `${index + 8}/3/2026`,
  title: questionBanks[index % questionBanks.length].title,
  attemptCount,
  questionBankId: questionBanks[index % questionBanks.length].id,
  examSetId: examSet.id,
}));

const questions = placementQuestions.slice(0, 4).map((item, index) => ({
  id: `demo-question-${item.id}`,
  orderNo: index + 1,
  points: 2.5,
  contentType: "TEXT",
  content: item.question,
  chain: [{ id: `demo-text-${item.id}`, contentType: "TEXT", content: item.question }],
  answers: item.options.map((content, answerIndex) => ({
    id: `demo-answer-${item.id}-${answerIndex}`,
    orderNo: answerIndex + 1,
    contentType: "TEXT",
    content,
    isCorrect: answerIndex === item.correctAnswer,
    isSelected: index === 0 ? answerIndex === item.correctAnswer : index === 1 && answerIndex === 0,
  })),
}));

export const practice = { questionBankName: questionBanks[0].title, questions };
export const randomQuestion = questions[0];
export const zones = [{ id: "demo-zone", name: "Khu vực minh họa" }];

export const certificate = {
  id: "demo-certificate",
  subject: "STEM",
  name: studentName,
  className,
  school: schoolName,
  level: "Xuất sắc",
  date,
};
export const profile = {
  user: { fullName: studentName, studentId: "HS-MINHHOA", className, school: schoolName, dob: "2015-06-15", goal: "Rèn luyện tư duy logic và kỹ năng giải quyết vấn đề." },
  stats: { totalAttempts: 8, averageScore: 8.25, highestScore: 9.5, percentileRank: 15 },
  certificates: [certificate],
};

const placementIntro = { guestName: studentName, questionBanks };
const teacherIntro = { guestName: teacherName };
const testScreens = (intro, questionBankName) => ({
  intro,
  test: {
    ...intro,
    attempt: {
      attemptId: "demo-attempt",
      questionBankId: questionBanks[0].id,
      questionBankName,
      guestName: intro.guestName,
      questions,
      timeLeft: 1080,
      answers: { [questions[0].id]: questions[0].answers[1].id },
    },
  },
  result: {
    ...intro,
    result: { guestName: intro.guestName, questionBankName, totalQuestions: 4, answeredQuestions: 4, correctQuestions: 3, fullScore: 10, score: 7.5 },
  },
});
export const placement = testScreens(placementIntro, "Bài đánh giá năng lực đầu vào");
export const teacherTest = testScreens(teacherIntro, "Bài kiểm tra năng lực giáo viên");

const students = [studentName, "Lê Hoàng Bảo", "Phạm Khánh Linh", "Võ Gia Hân", "Đỗ Nhật Nam", "Đặng Bảo Ngọc"].map((name, index) => ({
  id: `demo-student-${index + 1}`,
  name,
  avatar,
  className,
  schoolName,
  status: index < 3 ? "active" : "eliminated",
  lastQuestionNo: index < 3 ? 3 : 2,
  correctCount: index < 3 ? 2 : 1,
}));

export const goldenBellRoom = {
  roomId: "246810",
  code: "246810",
  status: "RUNNING",
  questionBankId: "demo-golden-bell",
  questionBankName: "Rung chuông vàng – Kiến thức tổng hợp",
  teacherName,
  totalQuestions: 10,
  questionNo: 3,
  questionDurationSeconds: GOLDEN_BELL_QUESTION_SECONDS,
  answerRevealed: false,
  currentQuestion: questions[0],
  usedQuestionIds: [questions[0].id],
  students,
};
export const rankingRoom = {
  ...goldenBellRoom,
  status: "FINISHED",
  questionNo: 10,
  endedAt: date,
  podiumSelections: { 1: students[0].id, 2: students[1].id, 3: students[2].id },
};
