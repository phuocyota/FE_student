import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { buildAssetUrl } from "../../api/client";
import { getAdminExamSetDetail, getAdminQuestionBankQuestions } from "../../api/admin";
import { getQuestionAnswerOptions } from "../../utils/questionContent";

// Hiển thị nội dung theo loại (chữ, ảnh, âm thanh)
function Content({ type, value, className = "" }) {
  if (!value) return null;
  if (type === "IMAGE") {
    return <img src={buildAssetUrl(value)} alt="" className={`max-h-80 rounded border border-slate-200 ${className}`} />;
  }
  if (type === "AUDIO") {
    return <audio controls src={buildAssetUrl(value)} className={className} />;
  }
  return <p className={`whitespace-pre-wrap ${className}`}>{value}</p>;
}

function QuestionItem({ question, index }) {
  const answers = getQuestionAnswerOptions(question);
  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span className="font-semibold text-emerald-900">Câu {index + 1}</span>
        {question.type && <span className="rounded bg-slate-100 px-1.5 py-0.5">{question.type}</span>}
        {question.point != null && <span>{question.point} điểm</span>}
      </div>
      <Content type={question.contentType} value={question.content} className="text-sm text-slate-900" />
      {answers.length > 0 && (
        <ol className="mt-3 space-y-2">
          {answers.map((answer, answerIndex) => (
            <li
              key={answer.id}
              className={`flex items-start gap-2 rounded border px-3 py-2 text-sm ${answer.isCorrect ? "border-emerald-400 bg-emerald-50" : "border-slate-200"}`}
            >
              <span className="font-semibold text-slate-600">{String.fromCharCode(65 + answerIndex)}.</span>
              <Content type={answer.contentType} value={answer.content} className="min-w-0 flex-1" />
              {answer.isCorrect && <CheckCircle2 aria-label="Đáp án đúng" className="shrink-0 text-emerald-700" size={18} />}
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

function QuestionList({ questions }) {
  const sorted = [...questions].sort((first, second) => (first.orderNo ?? 0) - (second.orderNo ?? 0));
  return (
    <ol className="space-y-3">
      {sorted.map((question, index) => <QuestionItem key={question.id} question={question} index={index} />)}
    </ol>
  );
}

function QuestionBankView({ questionBankId }) {
  const [state, setState] = useState({ status: "loading" });

  useEffect(() => {
    // Component được gắn key theo đề nên mỗi lần đổi đề sẽ mount lại với trạng thái "loading"
    const controller = new AbortController();
    getAdminQuestionBankQuestions(questionBankId, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ status: "done", data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ status: "error", message: error.message });
      });
    return () => controller.abort();
  }, [questionBankId]);

  if (state.status === "loading") return <p role="status" className="text-sm text-slate-600">Đang tải câu hỏi…</p>;
  if (state.status === "error") return <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.message}</p>;

  const sections = [...(state.data?.sections || [])].sort((first, second) => (first.orderNo ?? 0) - (second.orderNo ?? 0));
  const questions = state.data?.questions || [];
  // Câu hỏi không thuộc phần nào (khi đề có chia phần)
  const looseQuestions = sections.length > 0 ? questions.filter((question) => !question.sectionId) : questions;

  if (sections.length === 0 && questions.length === 0) {
    return <p className="text-sm text-slate-500">Đề này chưa có câu hỏi.</p>;
  }

  return (
    <div className="space-y-6">
      {sections.map((section) => (
        <section key={section.id} className="space-y-3">
          <div>
            <h3 className="font-bold text-slate-800">{section.title}</h3>
            {section.instruction && <p className="whitespace-pre-wrap text-sm text-slate-600">{section.instruction}</p>}
          </div>
          {section.questions?.length > 0
            ? <QuestionList questions={section.questions} />
            : <p className="text-sm text-slate-500">Phần này chưa có câu hỏi.</p>}
        </section>
      ))}
      {looseQuestions.length > 0 && <QuestionList questions={looseQuestions} />}
    </div>
  );
}

export default function AdminExamSetView() {
  const { examSetId } = useParams();
  const [state, setState] = useState({ status: "loading" });
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    getAdminExamSetDetail(examSetId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ status: "done", data });
        setSelectedId(data?.questionBanks?.[0]?.id ?? null);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ status: "error", message: error.message });
      });
    return () => controller.abort();
  }, [examSetId]);

  const examSet = state.data;
  const questionBanks = examSet?.questionBanks || [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        <Link to="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:underline">
          <ArrowLeft aria-hidden="true" size={16} />
          Quay lại trang quản trị
        </Link>

        {state.status === "loading" && <p role="status" className="text-sm text-slate-600">Đang tải bộ đề…</p>}
        {state.status === "error" && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.message}</p>}

        {examSet && (
          <>
            <header className="space-y-2 rounded-xl border border-slate-200 bg-white p-4">
              <h1 className="text-xl font-bold text-emerald-900">{examSet.name}</h1>
              {examSet.description && <p className="text-sm text-slate-600">{examSet.description}</p>}
              <div className="flex flex-wrap gap-2 text-xs">
                <span className={`rounded px-2 py-0.5 font-semibold ${examSet.status === "published" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                  {examSet.status === "published" ? "Đã xuất bản" : "Nháp"}
                </span>
                {examSet.classes?.length > 0
                  ? examSet.classes.map((item) => <span key={item.id} className="rounded bg-sky-50 px-2 py-0.5 text-sky-800">{item.name}</span>)
                  : <span className="rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">Chưa gắn lớp</span>}
              </div>
            </header>

            {questionBanks.length === 0 ? (
              <p className="text-sm text-slate-500">Bộ đề này chưa có đề con.</p>
            ) : (
              <>
                <div role="tablist" aria-label="Danh sách đề" className="flex flex-wrap gap-2">
                  {questionBanks.map((bank) => (
                    <button
                      key={bank.id}
                      type="button"
                      role="tab"
                      aria-selected={bank.id === selectedId}
                      onClick={() => setSelectedId(bank.id)}
                      className={`rounded-lg border px-3 py-2 text-sm font-semibold ${bank.id === selectedId ? "border-emerald-600 bg-emerald-700 text-white" : "border-slate-200 bg-white hover:bg-slate-100"}`}
                    >
                      {bank.title}
                      {bank.totalQuestions != null && <span className="ml-1 font-normal opacity-80">({bank.totalQuestions} câu)</span>}
                    </button>
                  ))}
                </div>
                {selectedId && <QuestionBankView key={selectedId} questionBankId={selectedId} />}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
