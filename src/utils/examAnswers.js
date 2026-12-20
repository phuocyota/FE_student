export const formatMatching = (leftItems, pairs) =>
  leftItems
    .filter(({ key }) => pairs?.[key] != null && pairs[key] !== "")
    .map(({ key }) => `${key}-${pairs[key]}`)
    .join(",");

export const formatOrdering = (items, keys) => {
  if (!items.length || !Array.isArray(keys) || keys.length !== items.length) return "";
  const selected = new Set(keys);
  return selected.size === items.length && items.every(({ key }) => selected.has(key))
    ? keys.join(",")
    : "";
};

const buildAnswer = (question, value) => {
  const questionId = question.id;
  const meta = question.chain?.[0]?.meta;
  switch (question.type) {
    case "MULTIPLE_CHOICE":
      return value?.length ? { questionId, selectedAnswerIds: value } : null;
    case "TEXT_INPUT": {
      const textValue = value?.trim();
      return textValue ? { questionId, textValue } : null;
    }
    case "MATCHING": {
      const textValue = formatMatching(meta?.leftItems ?? [], value);
      return textValue ? { questionId, textValue } : null;
    }
    case "ORDERING": {
      const textValue = formatOrdering(meta?.items ?? [], value);
      return textValue ? { questionId, textValue } : null;
    }
    default:
      return value != null && value !== "" ? { questionId, answerId: value } : null;
  }
};

export const isAnswered = (question, value) => buildAnswer(question, value) !== null;

export const buildExamAnswers = (questions, answers) =>
  questions.map((question) => buildAnswer(question, answers[question.id])).filter(Boolean);
