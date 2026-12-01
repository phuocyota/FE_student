import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { loginAdmin } from "../../api/admin";
import { ADMIN_TOKEN_KEY, ADMIN_USER_KEY, isUsableAdminSession } from "../../utils/adminSession";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const username = form.get("username").trim();
    const password = form.get("password");
    if (!username || !password) {
      setError("Vui lòng nhập tên đăng nhập và mật khẩu.");
      return;
    }

    setError("");
    setPending(true);
    try {
      const session = await loginAdmin({ username, password, deviceId: "web-browser" });
      if (!isUsableAdminSession(session?.accessToken, session)) {
        throw new Error("Phiên đăng nhập quản trị không hợp lệ.");
      }
      const { userId, userType, deviceId } = session;
      localStorage.setItem(ADMIN_USER_KEY, JSON.stringify({ userId, userType, deviceId, username }));
      localStorage.setItem(ADMIN_TOKEN_KEY, session.accessToken);
      toast.success("Đăng nhập thành công.");
      navigate("/admin", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
      toast.error(requestError.message);
    } finally {
      setPending(false);
    }
  };

  const inputClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:border-emerald-600 focus:outline-emerald-600";

  return (
    <section className="grid min-h-screen place-items-center bg-gradient-to-br from-emerald-100 via-emerald-50 to-white px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-emerald-100 bg-white p-6 shadow-xl shadow-emerald-950/5 sm:p-8">
        <div className="mb-5 grid size-12 place-items-center rounded-xl bg-emerald-100 text-emerald-800">
          <ShieldCheck aria-hidden="true" size={26} />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Đăng nhập quản trị</h1>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          <label className="block text-sm font-semibold text-slate-700">
            Tên đăng nhập
            <input className={inputClass} name="username" autoComplete="username" required disabled={pending} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Mật khẩu
            <input className={inputClass} name="password" type="password" autoComplete="current-password" required disabled={pending} />
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60" disabled={pending}>
            {pending ? "Đang đăng nhập…" : "Đăng nhập"}
          </button>
        </form>
      </div>
    </section>
  );
}
