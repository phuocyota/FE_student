import React from "react";
import { BookOpen } from "lucide-react";
import { Link } from "react-router-dom";

export default function GuideLink({ to, newTab = false, children }) {
  return (
    <Link
      to={to}
      target={newTab ? "_blank" : undefined}
      rel={newTab ? "noopener" : undefined}
      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
    >
      <BookOpen aria-hidden="true" className="shrink-0" size={16} />
      {children}
      {newTab && <span className="sr-only"> (mở trong thẻ mới)</span>}
    </Link>
  );
}
