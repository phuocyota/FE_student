import React, { useSyncExternalStore } from "react";
import { Navigate } from "react-router-dom";
import { ADMIN_TOKEN_KEY, ADMIN_USER_KEY, isUsableAdminSession, parseAdminUser } from "../../utils/adminSession";

const hasAdminSession = () => {
  try {
    return isUsableAdminSession(
      localStorage.getItem(ADMIN_TOKEN_KEY),
      parseAdminUser(localStorage.getItem(ADMIN_USER_KEY)),
    );
  } catch {
    return false;
  }
};

const subscribeToAdminSession = (onChange) => {
  window.addEventListener("storage", onChange);
  window.addEventListener("focus", onChange);
  const interval = window.setInterval(onChange, 1000);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("focus", onChange);
    window.clearInterval(interval);
  };
};

export default function AdminRoute({ children }) {
  const isSignedIn = useSyncExternalStore(subscribeToAdminSession, hasAdminSession, () => false);
  return isSignedIn ? children : <Navigate to="/admin/login" replace />;
}
