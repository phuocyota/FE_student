import React, { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import GuideLink from "./GuideLink";

export default function GuideLayout({ title, backTo, backLabel, relatedTo, relatedLabel, steps }) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [title]);

  return (
    <article className="min-h-screen bg-emerald-50/60 text-slate-900">
      <title>{title}</title>
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <Link
          to={backTo}
          className="inline-flex min-h-10 items-center gap-2 rounded-md text-sm font-semibold text-emerald-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          <ArrowLeft aria-hidden="true" className="shrink-0" size={16} />
          {backLabel}
        </Link>
        <h1 className="mt-3 mb-6 text-2xl font-bold tracking-tight text-emerald-950 sm:text-4xl">
          {title}
        </h1>
        <ol className="list-decimal space-y-3 ps-6 marker:font-bold marker:text-emerald-800 sm:ps-8">
          {steps.map(({ heading, content }) => (
            <li key={heading} className="rounded-xl border border-emerald-100 bg-white p-4 sm:p-5">
              <h2 className="text-lg font-bold text-emerald-950">{heading}</h2>
              <div className="mt-2 space-y-2 leading-relaxed text-slate-700">{content}</div>
            </li>
          ))}
        </ol>
        <footer className="mt-6">
          <GuideLink to={relatedTo}>{relatedLabel}</GuideLink>
        </footer>
      </div>
    </article>
  );
}
