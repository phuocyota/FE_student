import assert from "node:assert/strict";
import { test } from "node:test";
import { buildExamAnswers, formatMatching, formatOrdering, isAnswered } from "../src/utils/examAnswers.js";

const leftItems = ["1", "2", "3", "4"].map((key) => ({ key }));
const items = ["1", "2", "3"].map((key) => ({ key }));
const questions = [
  { id: 10, type: "SINGLE_CHOICE" },
  { id: 11, type: "MULTIPLE_CHOICE" },
  { id: 12, type: "TEXT_INPUT" },
  { id: 13, type: "MATCHING", chain: [{ meta: { leftItems } }] },
  { id: 14, type: "ORDERING", chain: [{ meta: { items } }] },
  { id: 15, type: "OLD_FORMAT" },
  { id: 16 },
];

test("nộp toàn bộ dạng câu bằng object theo ID, kể cả đề cũ", () => {
  const answers = {
    10: 0, 11: [7, 9], 12: "  I like milk.  ",
    13: { 4: "c", 2: "d", 1: "b", 3: "a" }, 14: ["2", "1", "3"],
    15: "abc", 16: 21,
  };
  assert.deepEqual(buildExamAnswers(questions, answers), [
    { questionId: 10, answerId: 0 },
    { questionId: 11, selectedAnswerIds: [7, 9] },
    { questionId: 12, textValue: "I like milk." },
    { questionId: 13, textValue: "1-b,2-d,3-a,4-c" },
    { questionId: 14, textValue: "2,1,3" },
    { questionId: 15, answerId: "abc" },
    { questionId: 16, answerId: 21 },
  ]);
  for (const question of questions) assert.ok(isAnswered(question, answers[question.id]));
});

test("bỏ qua câu trống, đã bỏ chọn hoặc chưa xếp đủ khi đếm và nộp", () => {
  for (const answers of [{}, { 10: null, 11: [], 12: " \n ", 13: { 1: "" }, 14: ["1"] }]) {
    assert.deepEqual(buildExamAnswers(questions, answers), []);
    for (const question of questions) assert.equal(isAnswered(question, answers[question.id]), false);
  }
});

test("chọn một đáp án trong câu nhiều lựa chọn và nối một phần vẫn tính đã làm", () => {
  assert.deepEqual(buildExamAnswers(questions, { 11: [8], 13: { 2: "", 3: "e" } }), [
    { questionId: 11, selectedAnswerIds: [8] },
    { questionId: 13, textValue: "3-e" },
  ]);
  assert.ok(isAnswered(questions[1], [8]));
  assert.ok(isAnswered(questions[3], { 3: "e" }));
  assert.equal(formatMatching([...leftItems].reverse(), { 1: "b", 3: "e" }), "3-e,1-b");
});

test("chỉ nhận thứ tự có đủ mỗi key đúng một lần", () => {
  assert.equal(formatOrdering(items, ["3", "1", "2"]), "3,1,2");
  assert.equal(formatOrdering(items, ["1", "1", "2"]), "");
  assert.equal(formatOrdering(items, ["1", "2", "4"]), "");
  assert.equal(formatOrdering([], []), "");
});
