export const createCorrectAnswerDraft = (type, savedIds) =>
  type === "SINGLE_CHOICE" && savedIds.size > 1 ? null : new Set(savedIds);

export const planCorrectAnswerChanges = (type, savedIds, draftIds) => {
  if (!draftIds || (type !== "SINGLE_CHOICE" && type !== "MULTIPLE_CHOICE")) {
    return { changes: [] };
  }

  const changes = [
    ...Array.from(draftIds).filter((id) => !savedIds.has(id)).map((id) => ({ id, isCorrect: true })),
    ...Array.from(savedIds).filter((id) => !draftIds.has(id)).map((id) => ({ id, isCorrect: false })),
  ];
  if (changes.length === 0) return { changes };

  if (type === "SINGLE_CHOICE" && draftIds.size !== 1) {
    return { error: "Hãy đánh dấu đúng một đáp án." };
  }
  if (type === "MULTIPLE_CHOICE" && draftIds.size === 0) {
    return { error: "Hãy đánh dấu ít nhất một đáp án đúng." };
  }
  return { changes };
};
