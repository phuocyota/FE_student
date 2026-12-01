import React, { useState } from "react";
import { adminSchools, adminZones } from "../../api/admin";
import AdminDirectoryTable from "./AdminDirectoryTable";

const resources = {
  zone: { title: "Khu vực", label: "khu vực", api: adminZones },
  school: { title: "Trường", label: "trường", api: adminSchools },
};

export default function AdminDirectory() {
  const [active, setActive] = useState("zone");

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <nav aria-label="Danh mục quản lý" className="flex gap-5 border-b border-slate-200 px-4 sm:px-6">
        {Object.entries(resources).map(([key, { title }]) => (
          <button
            key={key}
            type="button"
            aria-pressed={active === key}
            onClick={() => setActive(key)}
            className="border-b-2 border-transparent px-1 py-3 text-sm font-semibold text-slate-600 hover:text-emerald-800 aria-pressed:border-emerald-600 aria-pressed:text-emerald-800"
          >
            {title}
          </button>
        ))}
      </nav>
      <AdminDirectoryTable key={active} resource={resources[active]} isSchool={active === "school"} />
    </section>
  );
}
