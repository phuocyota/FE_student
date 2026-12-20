import React, { useEffect, useId, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, FileUp, Pencil, Trash2 } from "lucide-react";
import { buildAssetUrl } from "../../api/client";
import {
  getAdminExamSetDetail,
  getAdminQuestionBankQuestions,
  importAdminQuestionBankPdf,
  removeAdminQuestionBankResource,
  updateAdminAnswerContent,
  updateAdminAnswerCorrect,
  updateAdminQuestionContent,
  updateAdminQuestionDifficulty,
} from "../../api/admin";
import { createCorrectAnswerDraft, planCorrectAnswerChanges } from "../../utils/adminAnswerCorrect";
import { getQuestionAnswerOptions } from "../../utils/questionContent";
import GuideLink from "../../components/guide/GuideLink";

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

// Ghép các phần nội dung của một đáp án theo nextContent (đáp án nhiều phần: chữ + ảnh)
const buildAnswerParts = (answer, answersById) => {
  const parts = [];
  const visited = new Set();
  let current = answer;
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    parts.push(current);
    current = current.nextContent ? answersById.get(current.nextContent) : null;
  }
  return parts;
};

function QuestionItem({ question, index }) {
  const [difficulty, setDifficulty] = useState(question.difficulty ?? "EASY");
  const [isSavingDifficulty, setIsSavingDifficulty] = useState(false);
  const [difficultyError, setDifficultyError] = useState("");
  const [savedContent, setSavedContent] = useState(() => new Map());
  const [savedCorrectness, setSavedCorrectness] = useState(() => new Map());
  const [drafts, setDrafts] = useState(null);
  const [draftCorrectIds, setDraftCorrectIds] = useState(null);
  const [isSavingContent, setIsSavingContent] = useState(false);
  const [contentError, setContentError] = useState("");
  const correctAnswerGroup = useId();

  const handleDifficultyChange = async (nextDifficulty) => {
    if (isSavingDifficulty || isSavingContent || nextDifficulty === difficulty) return;
    setIsSavingDifficulty(true);
    setDifficulty(nextDifficulty);
    setDifficultyError("");
    try {
      await updateAdminQuestionDifficulty(question.id, nextDifficulty);
    } catch (error) {
      setDifficulty(difficulty);
      setDifficultyError(error.message || "Không thể cập nhật độ khó.");
    } finally {
      setIsSavingDifficulty(false);
    }
  };

  const answersById = new Map((question.answers || []).map((answer) => [answer.id, answer]));
  const answers = getQuestionAnswerOptions(question).map((answer) => ({
    answer,
    parts: buildAnswerParts(answer, answersById),
  }));
  const isSingleChoice = question.type === "SINGLE_CHOICE";
  const canEditCorrectness = answers.length > 0 && (isSingleChoice || question.type === "MULTIPLE_CHOICE");
  const editingCorrectness = Boolean(drafts) && canEditCorrectness;
  const savedCorrectIds = new Set(answers
    .filter(({ answer }) => savedCorrectness.get(answer.id) ?? answer.isCorrect)
    .map(({ answer }) => answer.id));
  // API mới trả "chain" gồm phần gốc + các phần nối tiếp (thường là hình ảnh của câu hỏi)
  const questionParts = question.chain?.length > 0
    ? question.chain
    : [{ id: question.id, contentType: question.contentType, content: question.content }];
  const textParts = new Map();
  for (const [kind, parts, updateContent] of [
    ["question", questionParts, updateAdminQuestionContent],
    ["answer", answers.flatMap(({ parts }) => parts), updateAdminAnswerContent],
  ]) {
    for (const part of parts) {
      if (part.contentType !== "IMAGE" && part.contentType !== "AUDIO") {
        textParts.set(`${kind}-${part.id}`, { part, updateContent });
      }
    }
  }

  const getSavedContent = (key, part) => savedContent.get(key) ?? part.content ?? "";

  const startEditing = () => {
    setDrafts(new Map(Array.from(textParts, ([key, { part }]) => [key, getSavedContent(key, part)])));
    if (canEditCorrectness) {
      setDraftCorrectIds(createCorrectAnswerDraft(question.type, savedCorrectIds));
    }
  };

  const closeEditor = () => {
    setDrafts(null);
    setDraftCorrectIds(null);
    setContentError("");
  };

  const handleSaveContent = async () => {
    if (!drafts || isSavingContent || isSavingDifficulty) return;
    const changes = Array.from(textParts).filter(([key, { part }]) =>
      drafts.get(key) !== getSavedContent(key, part));
    const { changes: correctChanges, error: correctError } =
      planCorrectAnswerChanges(question.type, savedCorrectIds, draftCorrectIds);
    if (correctError) {
      setContentError(correctError);
      return;
    }
    if (changes.length === 0 && correctChanges.length === 0) {
      closeEditor();
      return;
    }
    if (changes.some(([key]) => !drafts.get(key).trim())) {
      setContentError("Nội dung không được để trống hoặc chỉ chứa khoảng trắng.");
      return;
    }

    setIsSavingContent(true);
    setContentError("");
    try {
      for (const [key, { part, updateContent }] of changes) {
        const content = drafts.get(key);
        await updateContent(part.id, content);
        // Ghi nhận từng phần đã lưu để có thể thử lại hoặc huỷ sau khi gặp lỗi.
        setSavedContent((current) => new Map(current).set(key, content));
      }
      for (const { id, isCorrect } of correctChanges) {
        await updateAdminAnswerCorrect(id, isCorrect);
        setSavedCorrectness((current) => new Map(current).set(id, isCorrect));
      }
      closeEditor();
    } catch (error) {
      setContentError(error.message ? `Không thể lưu thay đổi. ${error.message}` : "Không thể lưu thay đổi.");
    } finally {
      setIsSavingContent(false);
    }
  };

  const changeCorrectAnswer = (id, checked) => {
    setDraftCorrectIds((current) => {
      if (isSingleChoice) return new Set([id]);
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const renderPart = (part, kind, label, className) => {
    const key = `${kind}-${part.id}`;
    if (!drafts?.has(key)) {
      return <Content key={part.id} type={part.contentType} value={getSavedContent(key, part)} className={className} />;
    }
    return (
      <label key={part.id} className="block space-y-1 text-sm font-semibold text-slate-700">
        <span>{label}</span>
        <textarea
          value={drafts.get(key)}
          onChange={(event) => {
            const content = event.target.value;
            setDrafts((current) => new Map(current).set(key, content));
          }}
          disabled={isSavingContent}
          rows={3}
          className="block w-full rounded border border-slate-300 bg-white px-2 py-1.5 font-normal text-slate-900 disabled:opacity-60"
        />
      </label>
    );
  };

  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span className="font-semibold text-emerald-900">Câu {index + 1}</span>
        {question.type && <span className="rounded bg-slate-100 px-1.5 py-0.5">{question.type}</span>}
        {question.point != null && <span>{question.point} điểm</span>}
        <div role="group" aria-label={`Độ khó câu ${index + 1}`} aria-busy={isSavingDifficulty} className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
          {Object.entries({ EASY: "Dễ", HARD: "Khó" }).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={difficulty === value}
              disabled={isSavingDifficulty || isSavingContent}
              onClick={() => handleDifficultyChange(value)}
              className={`rounded px-2 py-0.5 font-semibold disabled:cursor-wait ${difficulty === value ? "bg-emerald-700 text-white" : "text-slate-600 hover:bg-slate-200"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {difficultyError && <span role="alert" className="text-red-700">{difficultyError}</span>}
        {(textParts.size > 0 || canEditCorrectness) && !drafts && (
          <button
            type="button"
            onClick={startEditing}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Pencil aria-hidden="true" size={14} />
            Sửa
          </button>
        )}
      </div>
      <div className="space-y-2">
        {questionParts.map((part, partIndex) => renderPart(
          part, "question", `Câu ${index + 1} · Phần ${partIndex + 1}`, "text-sm text-slate-900",
        ))}
      </div>
      {answers.length > 0 && (
        <ol className="mt-3 space-y-2">
          {answers.map(({ answer, parts }, answerIndex) => {
            const letter = String.fromCharCode(65 + answerIndex);
            const showCorrect = !editingCorrectness && savedCorrectIds.has(answer.id);
            return (
              <li
                key={answer.id}
                className={`flex items-start gap-2 rounded border px-3 py-2 text-sm ${showCorrect ? "border-emerald-400 bg-emerald-50" : "border-slate-200"}`}
              >
                <span className="font-semibold text-slate-600">{letter}.</span>
                <div className="min-w-0 flex-1 space-y-1">
                  {parts.map((part, partIndex) => renderPart(
                    part, "answer", `Câu ${index + 1} · Đáp án ${letter} · Phần ${partIndex + 1}`,
                  ))}
                  {editingCorrectness && (
                    <label className="flex w-fit items-center gap-2 font-semibold text-slate-700">
                      <input
                        type={isSingleChoice ? "radio" : "checkbox"}
                        name={isSingleChoice ? correctAnswerGroup : undefined}
                        aria-label={`Đáp án đúng · Câu ${index + 1} · Đáp án ${letter}`}
                        checked={draftCorrectIds?.has(answer.id) ?? false}
                        disabled={isSavingContent}
                        onChange={(event) => changeCorrectAnswer(answer.id, event.target.checked)}
                        className="accent-emerald-700"
                      />
                      Đáp án đúng
                    </label>
                  )}
                </div>
                {showCorrect && <CheckCircle2 aria-label="Đáp án đúng" className="shrink-0 text-emerald-700" size={18} />}
              </li>
            );
          })}
        </ol>
      )}
      {drafts && (
        <div className="mt-3 space-y-2">
          {editingCorrectness && (
            <p className="text-sm text-slate-500">Thay đổi đáp án chỉ áp dụng cho bài nộp sau khi lưu. Bài đã nộp sẽ giữ nguyên điểm.</p>
          )}
          {contentError && <p role="alert" className="text-sm text-red-700">{contentError}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isSavingContent || isSavingDifficulty}
              onClick={handleSaveContent}
              className="rounded-md bg-emerald-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {isSavingContent ? "Đang lưu…" : "Lưu"}
            </button>
            <button
              type="button"
              disabled={isSavingContent}
              onClick={closeEditor}
              className="rounded-md border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Huỷ
            </button>
          </div>
        </div>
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

const toolButtonClass = "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-50";

// Thanh thao tác cho đề đang chọn: tải PDF (thêm câu) và xoá tài nguyên
function QuestionBankTools({ bank, onChanged }) {
  const fileInputRef = useRef(null);
  // Chế độ import của lần chọn file hiện tại: "append" (thêm câu) hoặc "replace" (ghi đè)
  const importModeRef = useRef("append");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);

  const handleImportPdf = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setMessage({ type: "error", text: "Chỉ chấp nhận file .pdf." });
      return;
    }
    const replace = importModeRef.current === "replace";
    const current = bank.totalQuestions ?? 0;
    const confirmText = replace
      ? "GHI ĐÈ đề \"" + bank.title + "\": xoá toàn bộ " + current + " câu, đáp án, ảnh/audio cũ rồi import PDF mới. Không thể hoàn tác. Tiếp tục?"
      : "Đề \"" + bank.title + "\" đang có " + current + " câu. File PDF sẽ được THÊM VÀO (không thay thế câu cũ). Tiếp tục?";
    if ((replace || current > 0) && !window.confirm(confirmText)) return;

    setBusy("import");
    setMessage(null);
    try {
      const result = await importAdminQuestionBankPdf(bank.id, file, { replace });
      setMessage({
        type: "success",
        text: "Đã import " + (result?.questions?.length ?? 0) + " câu. Đề hiện có " + (result?.totalQuestions ?? "?") + " câu.",
      });
      onChanged();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setBusy("");
    }
  };

  const handleRemoveResource = async () => {
    if (!window.confirm(
      "Xoá TOÀN BỘ câu hỏi, đáp án của đề \"" + bank.title + "\"? Đề vẫn được giữ trong bộ đề. Không thể hoàn tác.",
    )) return;

    setBusy("remove");
    setMessage(null);
    try {
      await removeAdminQuestionBankResource(bank.id);
      setMessage({ type: "success", text: "Đã xoá tài nguyên đề thi." });
      onChanged();
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileInputRef} type="file" accept=".pdf,application/pdf" hidden onChange={handleImportPdf} />
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() => {
            importModeRef.current = "append";
            fileInputRef.current?.click();
          }}
          className={toolButtonClass + " border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"}
        >
          <FileUp aria-hidden="true" size={16} />
          {busy === "import" ? "Đang import…" : "Tải đề PDF (thêm câu)"}
        </button>
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={() => {
            importModeRef.current = "replace";
            fileInputRef.current?.click();
          }}
          className={toolButtonClass + " border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"}
        >
          <FileUp aria-hidden="true" size={16} />
          Tải đề PDF (ghi đè)
        </button>
        <button
          type="button"
          disabled={Boolean(busy)}
          onClick={handleRemoveResource}
          className={toolButtonClass + " border-red-200 bg-white text-red-700 hover:bg-red-50"}
        >
          <Trash2 aria-hidden="true" size={16} />
          {busy === "remove" ? "Đang xoá…" : "Xoá tài nguyên"}
        </button>
      </div>
      {message && (
        <p role={message.type === "error" ? "alert" : "status"} className={"text-sm " + (message.type === "error" ? "text-red-700" : "text-emerald-800")}>
          {message.text}
        </p>
      )}
    </div>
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
  // Tăng khi import/xoá để tải lại bộ đề và câu hỏi
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getAdminExamSetDetail(examSetId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ status: "done", data });
        setSelectedId((current) =>
          data?.questionBanks?.some((bank) => bank.id === current) ? current : data?.questionBanks?.[0]?.id ?? null);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ status: "error", message: error.message });
      });
    return () => controller.abort();
  }, [examSetId, version]);

  const examSet = state.data;
  const questionBanks = examSet?.questionBanks || [];
  const selectedBank = questionBanks.find((bank) => bank.id === selectedId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link to="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-800 hover:underline">
            <ArrowLeft aria-hidden="true" size={16} />
            Quay lại trang quản trị
          </Link>
          <GuideLink section="admin">Hướng dẫn gắn độ khó</GuideLink>
        </div>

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
                {selectedBank && (
                  <QuestionBankTools key={selectedBank.id} bank={selectedBank} onChanged={() => setVersion((value) => value + 1)} />
                )}
                {selectedId && <QuestionBankView key={selectedId + "-" + version} questionBankId={selectedId} />}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
