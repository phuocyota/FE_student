import React, { useEffect, useId, useRef, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { listAdminSchoolClasses, listAdminSubjectOptions, updateAdminClassSubjects } from "../../api/admin";

const buttonClass = "rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50";

export default function AdminSchoolClassesDialog({ school, onClose }) {
  const dialogRef = useRef(null);
  const requestRef = useRef(null);
  const titleId = useId();
  const [classes, setClasses] = useState(null);
  const [subjects, setSubjects] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [editingId, setEditingId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [pending, setPending] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    requestRef.current = controller;

    listAdminSchoolClasses(school.id, signal).then((rows) => {
      if (!signal.aborted) setClasses(rows);
    }).catch((error) => {
      if (!signal.aborted) setLoadError(error.message);
    });

    return () => controller.abort();
  }, [school.id, retry]);

  const loadSubjects = async () => {
    const { signal } = requestRef.current;
    setSubjects({ loading: true });
    try {
      const rows = await listAdminSubjectOptions(signal);
      if (!signal.aborted) setSubjects({ rows });
    } catch (error) {
      if (!signal.aborted) setSubjects({ error: error.message });
    }
  };

  const editingClass = classes?.find((record) => record.id === editingId);
  const hasChanges = Boolean(editingClass && (
    editingClass.subjects.length !== selectedIds.length ||
    editingClass.subjects.some((subject) => !selectedIds.includes(subject.id))
  ));

  const handleClose = () => {
    if (pending) return;
    if (hasChanges && !window.confirm("Bạn có muốn đóng và bỏ các thay đổi chưa lưu?")) return;
    onClose();
  };

  const startEditing = (record) => {
    setEditingId(record.id);
    setSelectedIds(record.subjects.map((subject) => subject.id));
    setSaveError("");
    if (!subjects) loadSubjects();
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (pending || !subjects?.rows || !editingClass) return;
    if (!hasChanges) {
      setEditingId(null);
      return;
    }
    if (selectedIds.length === 0 && editingClass.subjects.length > 0 && !window.confirm(
      "Gỡ tất cả môn sẽ khiến học sinh của lớp thấy tất cả môn ngay sau khi lưu. Bạn có muốn tiếp tục?",
    )) return;

    const { signal } = requestRef.current;
    setSaveError("");
    setPending(true);
    try {
      const updated = await updateAdminClassSubjects(editingClass.id, selectedIds, signal);
      if (signal.aborted) return;
      setClasses((rows) => rows.map((record) => record.id === updated.id ? updated : record));
      setEditingId(null);
      toast.success("Cập nhật môn học của lớp thành công.", { toasterId: titleId });
    } catch (error) {
      if (!signal.aborted) setSaveError(error.message);
    } finally {
      if (!signal.aborted) setPending(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl bg-white text-slate-900 shadow-xl backdrop:bg-slate-950/50"
    >
      <div className="flex max-h-[90dvh] flex-col">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 p-5 sm:px-6">
          <div className="min-w-0">
            <h2 id={titleId} className="text-xl font-bold wrap-anywhere">Lớp và môn của {school.name}</h2>
            {classes && <p className="mt-1 text-sm text-slate-600">{classes.length} lớp</p>}
          </div>
          <button type="button" disabled={pending} className={buttonClass} onClick={handleClose}>Đóng</button>
        </header>

        <div className="min-h-0 overflow-y-auto p-5 sm:px-6">
          {!classes && !loadError && <p role="status" className="text-sm text-slate-600">Đang tải danh sách lớp…</p>}
          {loadError && (
            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">
              <span>{loadError}</span>
              <button type="button" className="font-semibold underline" onClick={() => {
                setLoadError("");
                setRetry((attempt) => attempt + 1);
              }}>Thử lại</button>
            </div>
          )}
          {classes?.length === 0 && <p className="text-sm text-slate-600">Trường này chưa có lớp.</p>}
          {classes?.length > 0 && (
            <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
              {classes.map((record) => (
                <li key={record.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-2">
                      <h3 className="font-semibold wrap-anywhere">{record.name}</h3>
                      {record.subjects.length > 0 ? (
                        <ul className="flex flex-wrap gap-2">
                          {record.subjects.map((subject) => (
                            <li key={subject.id} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 wrap-anywhere">{subject.name}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="inline-block rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">Chưa gắn môn – học sinh thấy tất cả môn</p>
                      )}
                    </div>
                    <button type="button" aria-label={`Sửa môn lớp ${record.name}`} disabled={editingId !== null} className={`${buttonClass} shrink-0`} onClick={() => startEditing(record)}>Sửa môn</button>
                  </div>

                  {editingId === record.id && (
                    <form onSubmit={handleSave} className="mt-4 space-y-3 rounded-lg bg-slate-50 p-3">
                      {subjects?.loading && <p role="status" className="text-sm text-slate-600">Đang tải danh sách môn…</p>}
                      {subjects?.error && (
                        <div role="alert" className="flex flex-wrap gap-3 text-sm text-red-700">
                          <span>{subjects.error}</span>
                          <button type="button" className="font-semibold underline" onClick={loadSubjects}>Thử lại</button>
                        </div>
                      )}
                      {subjects?.rows && (
                        <fieldset disabled={pending} className="space-y-2">
                          <legend className="mb-2 text-sm font-semibold">Môn học của lớp {record.name}</legend>
                          {subjects.rows.length === 0 && <p className="text-sm text-slate-600">Chưa có môn học.</p>}
                          <div className="grid gap-2 sm:grid-cols-2">
                            {subjects.rows.map((subject) => (
                              <label key={subject.id} className="flex min-w-0 items-start gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                                <input
                                  type="checkbox"
                                  checked={selectedIds.includes(subject.id)}
                                  className="mt-0.5 accent-emerald-700"
                                  onChange={(event) => {
                                    const { checked } = event.target;
                                    setSelectedIds((ids) => checked ? [...ids, subject.id] : ids.filter((id) => id !== subject.id));
                                  }}
                                />
                                <span className="min-w-0 wrap-anywhere">{subject.name} <span className="text-slate-600">({subject.code})</span></span>
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      )}
                      {selectedIds.length === 0 && <p className="text-sm text-amber-900">Học sinh của lớp này sẽ thấy tất cả môn khi danh sách môn để trống.</p>}
                      {saveError && <p role="alert" className="text-sm text-red-700">{saveError}</p>}
                      <div className="flex justify-end gap-2">
                        <button type="button" disabled={pending} className={buttonClass} onClick={() => setEditingId(null)}>Huỷ</button>
                        <button type="submit" disabled={pending || !subjects?.rows} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
                          {pending ? "Đang lưu…" : "Lưu"}
                        </button>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <Toaster toasterId={titleId} position="bottom-center" containerStyle={{ position: "absolute" }} />
    </dialog>
  );
}
