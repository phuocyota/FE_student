import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";
import { listAdminZoneOptions } from "../../api/admin";
import AdminDirectoryDialog from "./AdminDirectoryDialog";
import AdminSchoolClassesDialog from "./AdminSchoolClassesDialog";

const buttonClass = "rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50";
const inputClass = "min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-emerald-600";

export default function AdminDirectoryTable({ resource, isSchool }) {
  const { api, title, label } = resource;
  const [query, setQuery] = useState({ page: 1, search: "", zoneId: "" });
  const [loaded, setLoaded] = useState(null);
  const [zoneOptions, setZoneOptions] = useState(null);
  const [zoneError, setZoneError] = useState("");
  const [zoneRetry, setZoneRetry] = useState(0);
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    api.list({ ...query, signal }).then((result) => {
      if (signal.aborted) return;
      if (query.page > result.pageCount) {
        setQuery({ ...query, page: result.pageCount });
        return;
      }
      setLoaded({ query, result });
    }).catch((error) => {
      if (signal.aborted) return;
      setLoaded({ query, error: error.message });
      toast.error(error.message);
    });

    return () => controller.abort();
  }, [api, query]);

  useEffect(() => {
    if (!isSchool) return;
    const controller = new AbortController();
    const { signal } = controller;

    listAdminZoneOptions(signal).then((options) => {
      if (!signal.aborted) setZoneOptions(options);
    }).catch((error) => {
      if (signal.aborted) return;
      setZoneError(error.message);
      toast.error(error.message);
    });

    return () => controller.abort();
  }, [isSchool, zoneRetry]);

  const current = loaded?.query === query ? loaded : null;
  const result = current?.result;
  const canEdit = !isSchool || zoneOptions !== null;
  const reload = () => setQuery((previous) => ({ ...previous }));

  const handleSearch = (event) => {
    event.preventDefault();
    const search = new FormData(event.currentTarget).get("search").trim();
    setQuery((previous) => ({ ...previous, search, page: 1 }));
  };

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{title}</h2>
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => setDialog({ action: "create" })}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          <Plus aria-hidden="true" size={18} />
          Tạo {label}
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <form onSubmit={handleSearch} role="search" className="flex min-w-0 w-full gap-2 sm:w-auto">
          <input name="search" type="search" aria-label={`Tìm ${label} theo mã hoặc tên`} placeholder="Nhập mã hoặc tên" className={`${inputClass} w-full sm:w-64`} />
          <button type="submit" className={`${buttonClass} shrink-0`}>Tìm kiếm</button>
        </form>
        {isSchool && (
          <select
            aria-label="Lọc theo khu vực"
            className={`${inputClass} w-full sm:w-60`}
            value={query.zoneId}
            disabled={!zoneOptions}
            onChange={(event) => {
              const zoneId = event.target.value;
              setQuery((previous) => ({ ...previous, zoneId, page: 1 }));
            }}
          >
            <option value="">{zoneOptions || zoneError ? "Tất cả khu vực" : "Đang tải khu vực…"}</option>
            {zoneOptions?.map((zone) => <option key={zone.id} value={zone.id}>{zone.name} ({zone.code})</option>)}
          </select>
        )}
      </div>

      {zoneError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          <span>Không tải được khu vực. {zoneError}</span>
          <button type="button" className="font-semibold underline" onClick={() => {
            setZoneError("");
            setZoneRetry((attempt) => attempt + 1);
          }}>Tải lại khu vực</button>
        </div>
      )}

      {!current && <p role="status" className="py-5 text-sm text-slate-600">Đang tải danh sách…</p>}
      {current?.error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          <span>{current.error}</span>
          <button type="button" className="font-semibold underline" onClick={reload}>Thử lại</button>
        </div>
      )}

      {result && (
        <>
          <div
            role="region"
            aria-label={`Danh sách ${label}`}
            tabIndex={0}
            className="overflow-x-auto rounded-lg border border-slate-200"
          >
            <table className={`w-full text-left text-sm ${isSchool ? "min-w-[680px]" : "min-w-[400px]"}`}>
              <thead className="bg-slate-50 text-slate-700">
                <tr>
                  <th scope="col" className="px-4 py-3">Mã</th>
                  <th scope="col" className="px-4 py-3">Tên</th>
                  {isSchool && <th scope="col" className="px-4 py-3">Khu vực</th>}
                  {isSchool && <th scope="col" className="px-4 py-3">Địa chỉ</th>}
                  <th scope="col" className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 border-t border-slate-200">
                {result.rows.map((record) => (
                  <tr key={record.id} className="hover:bg-emerald-50/50">
                    <td className="max-w-36 px-4 py-3 font-semibold text-emerald-900 wrap-anywhere">{record.code}</td>
                    <td className="max-w-72 px-4 py-3 wrap-anywhere">{record.name}</td>
                    {isSchool && <td className="max-w-56 px-4 py-3 wrap-anywhere">{record.zoneName || "Chưa có khu vực"}</td>}
                    {isSchool && <td className="max-w-64 px-4 py-3 wrap-anywhere">{record.address || "Chưa có địa chỉ"}</td>}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {isSchool && <button type="button" aria-label={`Lớp và môn của ${record.name}`} className="rounded px-2 py-1 font-semibold text-emerald-800 hover:bg-emerald-100" onClick={() => setDialog({ action: "classes", record })}>Lớp &amp; môn</button>}
                      <button type="button" disabled={!canEdit} aria-label={`Sửa ${record.name}`} className="rounded px-2 py-1 font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50" onClick={() => setDialog({ action: "edit", record })}>Sửa</button>
                      <button type="button" aria-label={`Xóa ${record.name}`} className="rounded px-2 py-1 font-semibold text-red-700 hover:bg-red-50" onClick={() => setDialog({ action: "delete", record })}>Xóa</button>
                    </td>
                  </tr>
                ))}
                {result.rows.length === 0 && (
                  <tr><td colSpan={isSchool ? 5 : 3} className="px-4 py-8 text-center text-slate-600">Không tìm thấy {label}.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
            <p>{result.total} {label}</p>
            <nav aria-label="Phân trang" className="flex flex-wrap items-center gap-2">
              <button type="button" className={buttonClass} disabled={query.page <= 1} onClick={() => setQuery({ ...query, page: query.page - 1 })}>Trang trước</button>
              <span>Trang {result.page}/{result.pageCount}</span>
              <button type="button" className={buttonClass} disabled={query.page >= result.pageCount} onClick={() => setQuery({ ...query, page: query.page + 1 })}>Trang sau</button>
            </nav>
          </div>
        </>
      )}

      {dialog?.action === "classes" && (
        <AdminSchoolClassesDialog school={dialog.record} onClose={() => setDialog(null)} />
      )}
      {dialog && dialog.action !== "classes" && (
        <AdminDirectoryDialog
          {...dialog}
          resource={resource}
          isSchool={isSchool}
          zones={zoneOptions ?? []}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
