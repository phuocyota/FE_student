import React from "react";
import { Routes, Route, Navigate, matchPath, useLocation } from "react-router-dom";
import Header from "./components/layout/Header";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import ExamList from "./pages/ExamList";
import ExamDetail from "./pages/ExamDetail";
import ExamDoing from "./pages/ExamDoing";
import ExamDoingEnglish from "./pages/ExamDoingEnglish";
import ExamDashboard from "./pages/ExamDashboard";
import Profile from "./pages/Profile";
import ExamReview from "./pages/ExamReview";
import GoldenBellExam from "./pages/GoldenBellExam";
import GoldenBellArena from "./pages/GoldenBellArena";
import TeacherGoldenBell from "./pages/TeacherGoldenBell";
import Guide from "./pages/Guide";
import GoldenBellRanking from "./pages/GoldenBellRanking";
import PlacementTest from "./pages/PlacementTest";
import TeacherTest from "./pages/TeacherTest";

import ProtectedRoute from "./components/ProtectedRoute";
import CertificateView from "./components/profile/CertificateView";
import ExamRandom from "./pages/ExamRandom";
import AdminRoute from "./components/admin/AdminRoute";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminExamSetView from "./pages/admin/AdminExamSetView";
import { GUIDE_PATH, guideSectionPath } from "./config/guideRoutes";

import { Toaster } from "react-hot-toast";

const ReviewPage = React.lazy(() => import("./pages/review/ReviewPage"));

const App = () => {
  const location = useLocation();

  // 🔥 Các route KHÔNG hiển thị header
  const hideHeaderRoutes = ["/certificate-view"];

  const shouldHideHeader =
    matchPath("/review", location.pathname) ||
    matchPath(GUIDE_PATH, location.pathname) ||
    hideHeaderRoutes.includes(location.pathname) ||
    location.pathname.startsWith("/golden-bell-arena") ||
    // Student game room uses the full screen so the question and all answers fit without scrolling.
    /^\/golden-bell\/[^/]+/.test(location.pathname) ||
    location.pathname.startsWith("/teacher") ||
    location.pathname.toLowerCase().startsWith("/admin");

  return (
    <div className="min-h-screen px-safe pb-safe">
      <Toaster position="top-right" />

      {/* ✅ HEADER chỉ hiển thị khi KHÔNG phải trang certificate */}
      {!shouldHideHeader && <Header />}

      <main>
        <Routes>
          {/* 🔥 TRANG KHÔNG HEADER */}
          <Route path="/certificate-view" element={<CertificateView />} />
          <Route path={GUIDE_PATH} element={<Guide />} />

          {/* HOME */}
          <Route path="/" element={<Home />} />
          <Route
            path="/review"
            element={
              <React.Suspense fallback={<p className="py-10 text-center">Đang tải màn hình báo cáo…</p>}>
                <ReviewPage />
              </React.Suspense>
            }
          />
          <Route path="/placement-test" element={<PlacementTest />} />
          <Route path="/teacher-test" element={<TeacherTest />} />

          {/* DASHBOARD */}
          <Route
            path="/exam-dashboard"
            element={
              <ProtectedRoute>
                <ExamDashboard />
              </ProtectedRoute>
            }
          />

          {/* PROFILE */}
          <Route
            path="/profile-user"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          {/* LOGIN */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login/random-exam" element={<ExamRandom />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="/admin/huong-dan" element={<Navigate to={guideSectionPath("admin")} replace />} />
          <Route path="/admin/exam-sets/:examSetId" element={<AdminRoute><AdminExamSetView /></AdminRoute>} />

          {/* EXAM LIST */}
          <Route path="/exam-set/:examSetId" element={<ExamList />} />
          <Route path="/exam-set-detail/:examSetId" element={<ExamDetail />} />
          <Route path="/exam-set-all/:subjectId" element={<ExamList />} />

          {/* EXAM DETAIL */}
          <Route
            path="/exam/:examSetId/:id"
            element={
              <ProtectedRoute>
                <ExamDetail />
              </ProtectedRoute>
            }
          />

          {/* EXAM DOING */}
          <Route
            path="/exam-doing/:id"
            element={
              <ProtectedRoute>
                <ExamDoing />
              </ProtectedRoute>
            }
          />

          <Route
            path="/exam-random/:id"
            element={<ExamRandom />}
          />

          <Route
            path="/exam-random"
            element={<ExamRandom />}
          />

          <Route
            path="/golden-bell"
            element={
              <ProtectedRoute redirectTo="/register">
                <GoldenBellExam />
              </ProtectedRoute>
            }
          />

          <Route
            path="/golden-bell/:id"
            element={
              <ProtectedRoute redirectTo="/register">
                <GoldenBellExam />
              </ProtectedRoute>
            }
          />

          <Route
            path="/golden-bell-arena"
            element={<GoldenBellArena />}
          />

          <Route
            path="/golden-bell-arena/:id"
            element={<GoldenBellArena />}
          />

          <Route path="/teacher/demo" element={<Navigate to="/teacher" replace />} />
          <Route path="/teacher/huong-dan" element={<Navigate to={guideSectionPath("giao-vien")} replace />} />
          <Route path="/xep-hang" element={<GoldenBellRanking />} />
          <Route
            path="/teacher"
            element={<TeacherGoldenBell />}
          />

          <Route
            path="/teacher/:id"
            element={<TeacherGoldenBell />}
          />

          {/* EXAM ENGLISH */}
          <Route
            path="/exam-doing-english"
            element={
              <ProtectedRoute>
                <ExamDoingEnglish />
              </ProtectedRoute>
            }
          />

          {/* REVIEW */}
          <Route
            path="/exam-review/:id"
            element={
              <ProtectedRoute>
                <ExamReview />
              </ProtectedRoute>
            }
          />

          {/* ⚠️ nếu không dùng thì nên xoá tránh conflict */}
          {/* 
        <Route
          path="/exam-review/:attemptId"
          element={
            <ProtectedRoute>
              <ExamDoing />
            </ProtectedRoute>
          }
        />
        */}
        </Routes>
      </main>
    </div>
  );
};

export default App;
