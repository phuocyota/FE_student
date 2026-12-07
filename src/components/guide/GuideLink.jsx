import React from "react";
import { BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { guideSectionPath } from "../../config/guideRoutes";

export default function GuideLink({ section, children }) {
  return (
    <Link
      to={guideSectionPath(section)}
      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
    >
      <BookOpen aria-hidden="true" className="shrink-0" size={16} />
      {children}
    </Link>
  );
}
