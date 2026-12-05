import React, { useEffect } from "react";
import { ArrowLeft, ArrowRight, Maximize2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import CertificateView from "../../components/profile/CertificateView";
import ExamDashboard from "../ExamDashboard";
import ExamDetail from "../ExamDetail";
import ExamDoing from "../ExamDoing";
import ExamDoingEnglish from "../ExamDoingEnglish";
import ExamList from "../ExamList";
import ExamRandom from "../ExamRandom";
import ExamReview from "../ExamReview";
import GoldenBellArena from "../GoldenBellArena";
import GoldenBellExam from "../GoldenBellExam";
import GoldenBellRanking from "../GoldenBellRanking";
import Home from "../Home";
import Login from "../Login";
import PlacementTest from "../PlacementTest";
import Profile from "../Profile";
import Register from "../Register";
import TeacherGoldenBell from "../TeacherGoldenBell";
import TeacherTest from "../TeacherTest";
import {
  certificate, dashboardRows, examDetail, goldenBellRoom, grades, placement,
  practice, profile, randomQuestion, rankingRoom, subject, teacherName, teacherTest, zones,
} from "./fixtures";

const groups = [
  {
    name: "Học sinh",
    screens: [
      ["home", "Trang chủ", <Home previewGrades={grades} />],
      ["login", "Đăng nhập học sinh", <Login />],
      ["register", "Đăng ký học sinh", <Register preview={{ zones }} />],
      ["exam-list", "Danh sách bộ đề", <ExamList previewSubject={subject} />],
      ["exam-detail", "Chi tiết bộ đề và lịch sử thi", <ExamDetail preview={examDetail} />],
      ["exam-doing", "Làm bài thi", <ExamDoing preview={practice} />],
      ["exam-english", "Làm bài thi Tiếng Anh", <ExamDoingEnglish preview />],
      ["exam-random", "Luyện câu hỏi ngẫu nhiên", <ExamRandom previewQuestion={randomQuestion} />],
      ["exam-dashboard", "Thành tích luyện đề", <ExamDashboard previewRows={dashboardRows} />],
      ["exam-review", "Xem lại bài thi", <ExamReview preview={practice} />],
      ["profile", "Hồ sơ và chứng chỉ", <Profile preview={profile} />],
      ["certificate", "Mẫu chứng chỉ", <CertificateView previewCertificate={certificate} />],
      ["placement", "Giới thiệu bài đánh giá đầu vào", <PlacementTest preview={placement.intro} />],
      ["placement-doing", "Làm bài đánh giá đầu vào", <PlacementTest preview={placement.test} />],
      ["placement-result", "Kết quả đánh giá đầu vào", <PlacementTest preview={placement.result} />],
    ],
  },
  {
    name: "Giáo viên",
    screens: [
      ["teacher-test", "Giới thiệu bài kiểm tra giáo viên", <TeacherTest preview={teacherTest.intro} />],
      ["teacher-test-doing", "Làm bài kiểm tra giáo viên", <TeacherTest preview={teacherTest.test} />],
      ["teacher-test-result", "Kết quả kiểm tra giáo viên", <TeacherTest preview={teacherTest.result} />],
    ],
  },
  {
    name: "Rung chuông vàng",
    screens: [
      ["bell-lobby", "Nhập mã phòng", <GoldenBellExam />],
      ["bell-student", "Màn hình thi của học sinh", <GoldenBellExam previewRoom={goldenBellRoom} />],
      ["bell-teacher-login", "Đăng nhập giáo viên", <TeacherGoldenBell preview={{ teacherName }} />],
      ["bell-teacher", "Bảng điều khiển giáo viên", <TeacherGoldenBell preview={{ teacherName, room: goldenBellRoom }} />],
      ["bell-arena", "Sân thi đấu trình chiếu", <GoldenBellArena previewRoom={goldenBellRoom} />],
      ["bell-ranking-form", "Tra cứu bảng xếp hạng", <GoldenBellRanking preview />],
      ["bell-ranking", "Bảng xếp hạng và bục vinh danh", <GoldenBellRanking previewRoom={rankingRoom} />],
    ],
  },
];

const screens = groups.flatMap((group) => group.screens);
const reviewLink = (key) => `/review?screen=${key}`;
const buttonClass = "inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-50";

const blockPreviewAction = (event) => {
  event.preventDefault();
  event.stopPropagation();
};

export default function ReviewPage() {
  const [params, setParams] = useSearchParams();
  const screenKey = params.get("screen");
  const screenIndex = screens.findIndex(([key]) => key === screenKey);
  const screen = screens[screenIndex];
  const focused = Boolean(screen) && params.get("focus") === "1";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screenKey, focused]);

  useEffect(() => {
    if (!focused) return;
    const restoreToolbar = (event) => {
      if (event.key === "Escape") setParams({ screen: screenKey }, { replace: true });
    };
    window.addEventListener("keydown", restoreToolbar);
    return () => window.removeEventListener("keydown", restoreToolbar);
  }, [focused, screenKey, setParams]);

  if (!screen) {
    return (
      <div className="min-h-screen bg-emerald-50/50 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-5xl">
          <header className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-emerald-950 sm:text-4xl">Màn hình báo cáo</h1>
            <p className="mt-2 text-slate-600">Chọn màn hình để xem hoặc chụp ảnh với dữ liệu mẫu. Không cần đăng nhập.</p>
            {screenKey && <p role="status" className="mt-3 text-sm text-amber-800">Màn hình này không có trong danh mục.</p>}
          </header>
          <div className="grid items-start gap-5 md:grid-cols-3">
            {groups.map(({ name, screens: entries }) => (
              <section key={name} className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm">
                <h2 className="border-b border-emerald-100 bg-emerald-50 px-5 py-4 font-bold text-emerald-950">{name}</h2>
                <ul className="divide-y divide-slate-100">
                  {entries.map(([key, label]) => (
                    <li key={key}>
                      <Link to={reviewLink(key)} className="flex items-center justify-between gap-3 px-5 py-3 text-sm font-medium text-slate-800 hover:bg-emerald-50 hover:text-emerald-900">
                        {label}<ArrowRight aria-hidden="true" size={16} className="shrink-0 text-emerald-600" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const [key, label, preview] = screen;
  const previous = screens[screenIndex - 1];
  const next = screens[screenIndex + 1];

  return (
    <>
      {!focused && (
        <header className="relative z-50 border-b border-emerald-200 bg-emerald-50 px-4 py-3 print:hidden">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Link to="/review" className={buttonClass}><ArrowLeft size={17} aria-hidden="true" /> Danh mục</Link>
              <div>
                <p className="font-semibold text-emerald-950">{label}</p>
                <p className="text-xs text-emerald-800">Dữ liệu mẫu · Chỉ xem</p>
              </div>
            </div>
            <nav aria-label="Điều hướng màn hình báo cáo" className="flex flex-wrap gap-2">
              {previous && <Link to={reviewLink(previous[0])} className={buttonClass} aria-label={`Màn trước: ${previous[1]}`}><ArrowLeft size={17} aria-hidden="true" /></Link>}
              {next && <Link to={reviewLink(next[0])} className={buttonClass} aria-label={`Màn sau: ${next[1]}`}><ArrowRight size={17} aria-hidden="true" /></Link>}
              <button type="button" className={buttonClass} title="Nhấn Esc để hiện thanh điều hướng" onClick={() => setParams({ screen: key, focus: "1" }, { replace: true })}>
                <Maximize2 size={16} aria-hidden="true" /> Chế độ chụp ảnh
              </button>
            </nav>
          </div>
        </header>
      )}
      {focused && <Link to={reviewLink(key)} replace className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3">Hiện thanh điều hướng</Link>}
      <section
        key={key}
        aria-label={label}
        onClickCapture={blockPreviewAction}
        onAuxClickCapture={blockPreviewAction}
        onChangeCapture={blockPreviewAction}
        onSubmitCapture={blockPreviewAction}
        onContextMenuCapture={(event) => {
          if (event.target.closest?.("a")) blockPreviewAction(event);
        }}
      >
        {preview}
      </section>
    </>
  );
}
