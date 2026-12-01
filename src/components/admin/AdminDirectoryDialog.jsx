import React, { useEffect, useId, useRef, useState } from "react";
import toast from "react-hot-toast";

export default function AdminDirectoryDialog({ action, record, resource, isSchool, zones, onClose, onSaved }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const isDelete = action === "delete";
  const isEdit = action === "edit";
  const verb = { create: "Tạo", edit: "Sửa", delete: "Xóa" }[action];
  const { label, api } = resource;

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const values = {};

    if (!isDelete) {
      values.code = form.get("code").trim();
      values.name = form.get("name").trim();
      if (!values.code || !values.name) {
        setError(`Vui lòng nhập mã và tên ${label}.`);
        return;
      }
      if (isSchool) {
        const zoneId = form.get("zoneId") || null;
        const address = form.get("address").trim();
        if (isEdit ? zoneId !== (record.zoneId ?? null) : zoneId) values.zoneId = zoneId;
        if (isEdit ? address !== (record.address ?? "") : address) values.address = address;
      }
    }

    setError("");
    setPending(true);
    try {
      if (isDelete) await api.remove(record.id);
      else if (isEdit) await api.update(record.id, values);
      else await api.create(values);

      toast.success(`${verb === "Sửa" ? "Cập nhật" : verb} ${label} thành công.`);
      onSaved();
    } catch (requestError) {
      setError(requestError.message);
      toast.error(requestError.message);
    } finally {
      setPending(false);
    }
  };

  const inputClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-emerald-600 focus:outline-emerald-600";
  const missingZone = record?.zoneId && !zones.some((zone) => zone.id === record.zoneId);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-xl backdrop:bg-slate-950/50 sm:p-6"
    >
      <h2 id={titleId} className="text-xl font-bold">{verb} {label}</h2>
      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        {isDelete ? (
          <div className="space-y-2 text-sm text-slate-700">
            <p>Bạn có muốn xóa {label} <strong className="wrap-anywhere">{record.name}</strong>?</p>
            {!isSchool && <p>Các trường thuộc khu vực này sẽ chuyển sang trạng thái chưa có khu vực.</p>}
          </div>
        ) : (
          <fieldset disabled={pending} className="space-y-4">
            <label className="block text-sm font-medium">
              Mã {label}
              <input name="code" className={inputClass} defaultValue={record?.code} required maxLength={isSchool ? undefined : 50} />
            </label>
            <label className="block text-sm font-medium">
              Tên {label}
              <input name="name" className={inputClass} defaultValue={record?.name} required maxLength={isSchool ? undefined : 255} />
            </label>
            {isSchool && (
              <>
                <label className="block text-sm font-medium">
                  Khu vực
                  <select name="zoneId" className={inputClass} defaultValue={record?.zoneId ?? ""}>
                    <option value="">Chưa có khu vực</option>
                    {missingZone && <option value={record.zoneId}>{record.zoneName || "Khu vực hiện tại"}</option>}
                    {zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name} ({zone.code})</option>)}
                  </select>
                </label>
                <label className="block text-sm font-medium">
                  Địa chỉ
                  <input name="address" className={inputClass} defaultValue={record?.address ?? ""} />
                </label>
              </>
            )}
          </fieldset>
        )}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            autoFocus={isDelete}
            disabled={pending}
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-60"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={pending}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${isDelete ? "bg-red-700 hover:bg-red-800" : "bg-emerald-700 hover:bg-emerald-800"}`}
          >
            {pending ? "Đang xử lý…" : isEdit ? "Lưu thay đổi" : `${verb} ${label}`}
          </button>
        </div>
      </form>
    </dialog>
  );
}
