import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, FileText, LogOut, School, ShieldCheck } from "lucide-react";
import AdminDirectory from "../../components/admin/AdminDirectory";
import AdminExamSetList from "../../components/admin/AdminExamSetList";
import GuideLink from "../../components/guide/GuideLink";
import { ADMIN_TOKEN_KEY, ADMIN_USER_KEY, parseAdminUser } from "../../utils/adminSession";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [showDirectory, setShowDirectory] = useState(false);
  const [showExamSets, setShowExamSets] = useState(false);
  const admin = parseAdminUser(localStorage.getItem(ADMIN_USER_KEY));

  const logout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-emerald-100 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-3 px-4 py-4 sm:px-6">
          <h1 className="flex items-center gap-2 text-lg font-bold text-emerald-900">
            <ShieldCheck aria-hidden="true" size={22} />
            Trang quản trị
          </h1>
          <div className="flex min-w-0 flex-wrap items-center gap-3 text-sm">
            <span className="max-w-56 truncate font-medium text-slate-700" title={admin?.username}>
              {admin?.username || "Quản trị viên"}
            </span>
            <GuideLink to="/admin/huong-dan">Hướng dẫn gắn độ khó</GuideLink>
            <button type="button" onClick={logout} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold hover:bg-slate-100">
              <LogOut aria-hidden="true" size={16} />
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <button
          type="button"
          aria-expanded={showDirectory}
          aria-controls="admin-directory"
          onClick={() => setShowDirectory((shown) => !shown)}
          className="flex w-full items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left text-base font-semibold text-emerald-900 hover:bg-emerald-100 sm:text-lg"
        >
          <School aria-hidden="true" className="shrink-0" size={22} />
          <span className="flex-1">Quản lý Khu vực &amp; Trường</span>
          <ChevronDown aria-hidden="true" size={20} className={showDirectory ? "rotate-180" : ""} />
        </button>

        <div id="admin-directory" hidden={!showDirectory}>
          {showDirectory && <AdminDirectory />}
        </div>

        <button
          type="button"
          aria-expanded={showExamSets}
          aria-controls="admin-exam-sets"
          onClick={() => setShowExamSets((shown) => !shown)}
          className="flex w-full items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left text-base font-semibold text-emerald-900 hover:bg-emerald-100 sm:text-lg"
        >
          <FileText aria-hidden="true" className="shrink-0" size={22} />
          <span className="flex-1">Tất cả đề thi</span>
          <ChevronDown aria-hidden="true" size={20} className={showExamSets ? "rotate-180" : ""} />
        </button>

        <div id="admin-exam-sets" hidden={!showExamSets}>
          {showExamSets && <AdminExamSetList />}
        </div>
      </div>
    </div>
  );
}
