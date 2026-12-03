import React, { useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { getGrades } from "../../api/grade";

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

  useEffect(() => {
    let cancelled = false;
    getGrades()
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
                              <a
                                href={`/exam-set-detail/${exam.id}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Xem ${exam.title}`}
                                className="inline-flex shrink-0 items-center gap-1 font-semibold text-emerald-800 hover:underline"
                              >
                                Xem <ExternalLink aria-hidden="true" size={14} />
                              </a>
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
