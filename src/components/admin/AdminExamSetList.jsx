import React, { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { getGrades } from "../../api/grade";
import { listAllAdminExamSets } from "../../api/admin";
import { ADMIN_TOKEN_KEY } from "../../utils/adminSession";

const inputClass = "min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-emerald-600";

// Lấy danh sách khối từ API grade?isGetAllDetail=true (khối → môn → bộ đề)
const toGradeList = (response) => {
  const rows = response?.data?.data;
  if (!Array.isArray(rows)) {
    throw new Error("Dữ liệu khối từ máy chủ không hợp lệ.");
  }
  return rows;
};

// Bỏ dấu tiếng Việt để tìm kiếm không phân biệt dấu
const normalizeText = (value) =>
  (value || "").normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

const countExamSets = (subjects) =>
  subjects.reduce((count, subject) => count + subject.examSets.length, 0);

export default function AdminExamSetList() {
  const [state, setState] = useState({ status: "loading" });
  const [search, setSearch] = useState("");
  const [retry, setRetry] = useState(0);
  const [unclassified, setUnclassified] = useState({ status: "loading" });
  const [unclassifiedRetry, setUnclassifiedRetry] = useState(0);

  // Tải toàn bộ đề; đề nào API grade không trả về (không gắn lớp, hoặc lớp thiếu khối/môn) là chưa phân loại
  useEffect(() => {
    const controller = new AbortController();
    listAllAdminExamSets(controller.signal)
      .then((examSets) => {
        if (controller.signal.aborted) return;
        const rows = [...examSets].sort((first, second) => (first.name || "").localeCompare(second.name || "", "vi"));
        setUnclassified({ status: "done", rows });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setUnclassified({ status: "error", message: error.message });
      });
    return () => controller.abort();
  }, [unclassifiedRetry]);

  useEffect(() => {
    let cancelled = false;
    getGrades(localStorage.getItem(ADMIN_TOKEN_KEY))
      .then((response) => {
        if (!cancelled) setState({ status: "done", grades: toGradeList(response) });
      })
      .catch((error) => {
        if (!cancelled) setState({ status: "error", message: error.message });
      });
    return () => {
      cancelled = true;
    };
  }, [retry]);

  // Lọc theo tên đề hoặc tên môn
  const filtered = useMemo(() => {
    if (state.status !== "done") return [];
    const keyword = normalizeText(search.trim());
    return state.grades
      .map((item) => ({
        ...item,
        subjects: (item.subjects || [])
          .map((subject) => ({
            ...subject,
            examSets: keyword && !normalizeText(subject.name).includes(keyword)
              ? (subject.examSets || []).filter((exam) => normalizeText(exam.title).includes(keyword))
              : subject.examSets || [],
          }))
          .filter((subject) => !keyword || subject.examSets.length > 0),
      }))
      .filter((item) => !keyword || item.subjects.length > 0);
  }, [state, search]);

  const totalExamSets = filtered.reduce((sum, item) => sum + countExamSets(item.subjects), 0);

  const unclassifiedRows = useMemo(() => {
    if (unclassified.status !== "done" || state.status !== "done") return [];
    const classifiedIds = new Set(
      state.grades.flatMap((item) => (item.subjects || []).flatMap((subject) => (subject.examSets || []).map((exam) => exam.id))),
    );
    const keyword = normalizeText(search.trim());
    return unclassified.rows.filter((exam) =>
      !classifiedIds.has(exam.id) && (!keyword || normalizeText(exam.name).includes(keyword)));
  }, [unclassified, state, search]);

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Tất cả đề thi</h2>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Tìm theo tên đề hoặc môn"
          placeholder="Tìm theo tên đề hoặc môn"
          className={`${inputClass} w-full sm:w-72`}
        />
      </div>

      <details open={Boolean(search.trim())} className="rounded-lg border border-amber-300 bg-amber-50/60">
        <summary className="cursor-pointer px-4 py-3 font-semibold text-amber-900">
          Chưa phân loại
          <span className="ml-2 text-sm font-normal text-amber-800">
            {unclassified.status === "error" ? "Lỗi tải" : unclassified.status === "done" && state.status === "done" ? `${unclassifiedRows.length} đề không nằm trong khối/môn nào` : "Đang tải…"}
          </span>
        </summary>
        <div className="border-t border-amber-200 bg-white px-4 py-3">
          {unclassified.status === "error" && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-800">
              <span>{unclassified.message}</span>
              <button type="button" className="font-semibold underline" onClick={() => {
                setUnclassified({ status: "loading" });
                setUnclassifiedRetry((attempt) => attempt + 1);
              }}>Thử lại</button>
            </div>
          )}
          {unclassified.status === "done" && unclassifiedRows.length === 0 && (
            <p className="text-sm text-slate-500">Không có đề chưa phân loại.</p>
          )}
          {unclassifiedRows.length > 0 && (
            <ul className="space-y-1">
              {unclassifiedRows.map((exam) => (
                <li key={exam.id} className="flex items-center justify-between gap-3 rounded px-2 py-1 text-sm hover:bg-amber-50">
                  <span className="min-w-0 wrap-anywhere">
                    {exam.name || "(Chưa đặt tên)"}
                    {(exam.classIds?.length > 0 || exam.classId) && (
                      <span className="ml-2 rounded bg-sky-50 px-1.5 py-0.5 text-xs text-sky-800">Có lớp nhưng lớp thiếu khối/môn</span>
                    )}
                    <span className={`ml-2 rounded px-1.5 py-0.5 text-xs font-semibold ${exam.status === "published" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                      {exam.status === "published" ? "Đã xuất bản" : "Nháp"}
                    </span>
                  </span>
                  <Link
                    to={`/admin/exam-sets/${exam.id}`}
                    aria-label={`Xem ${exam.name}`}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-emerald-800 hover:underline"
                  >
                    <Eye aria-hidden="true" size={14} /> Xem
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </details>

      {state.status === "loading" && <p role="status" className="py-5 text-sm text-slate-600">Đang tải danh sách…</p>}
      {state.status === "error" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          <span>{state.message}</span>
          <button type="button" className="font-semibold underline" onClick={() => {
            setState({ status: "loading" });
            setRetry((attempt) => attempt + 1);
          }}>Thử lại</button>
        </div>
      )}

      {state.status === "done" && (
        <>
          <p className="text-sm text-slate-600">{filtered.length} khối · {totalExamSets} đề</p>
          {filtered.length === 0 && <p className="py-8 text-center text-sm text-slate-600">Không tìm thấy đề thi.</p>}
          <div className="space-y-3">
            {filtered.map((item) => (
              <details key={item.grade.id} open={Boolean(search.trim())} className="rounded-lg border border-slate-200 bg-white">
                <summary className="cursor-pointer px-4 py-3 font-semibold text-emerald-900">
                  {item.grade.name}
                  <span className="ml-2 text-sm font-normal text-slate-500">
                    {item.subjects.length} môn · {countExamSets(item.subjects)} đề
                  </span>
                </summary>
                <div className="divide-y divide-slate-100 border-t border-slate-200">
                  {item.subjects.length === 0 && <p className="px-4 py-3 text-sm text-slate-500">Chưa có môn.</p>}
                  {item.subjects.map((subject) => (
                    <div key={subject.id} className="px-4 py-3">
                      <h3 className="text-sm font-semibold text-slate-800">
                        {subject.name} <span className="font-normal text-slate-500">({subject.examSets.length} đề)</span>
                      </h3>
                      {subject.examSets.length === 0 ? (
                        <p className="mt-1 text-sm text-slate-500">Chưa có đề.</p>
                      ) : (
                        <ul className="mt-2 space-y-1">
                          {subject.examSets.map((exam) => (
                            <li key={exam.id} className="flex items-center justify-between gap-3 rounded px-2 py-1 text-sm hover:bg-emerald-50/50">
                              <span className="min-w-0 wrap-anywhere">{exam.title || "(Chưa đặt tên)"}</span>
                              <Link
                                to={`/admin/exam-sets/${exam.id}`}
                                aria-label={`Xem ${exam.title}`}
                                className="inline-flex shrink-0 items-center gap-1 font-semibold text-emerald-800 hover:underline"
                              >
                                <Eye aria-hidden="true" size={14} /> Xem
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
