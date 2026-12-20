import assert from "node:assert/strict";
import test from "node:test";
import { createCorrectAnswerDraft, planCorrectAnswerChanges } from "../src/utils/adminAnswerCorrect.js";

test("đánh dấu đáp án đúng mới trước, sau đó bỏ chọn và bỏ qua đáp án không đổi", () => {
  const savedIds = new Set(["a", "b"]);
  const draftIds = new Set(["b", "c", "d"]);

  assert.deepEqual(planCorrectAnswerChanges("MULTIPLE_CHOICE", savedIds, draftIds).changes, [
    { id: "c", isCorrect: true },
    { id: "d", isCorrect: true },
    { id: "a", isCorrect: false },
  ]);
});

test("câu chọn một có nhiều đáp án đúng bắt đầu với radio trống và cho phép giữ một đáp án cũ", () => {
  const savedIds = new Set(["a", "b"]);
  const draftIds = createCorrectAnswerDraft("SINGLE_CHOICE", savedIds);
  assert.equal(draftIds, null);
  assert.deepEqual(planCorrectAnswerChanges("SINGLE_CHOICE", savedIds, draftIds).changes, []);
  assert.deepEqual(planCorrectAnswerChanges("SINGLE_CHOICE", savedIds, new Set(["b"])).changes, [
    { id: "a", isCorrect: false },
  ]);
});

test("chỉ kiểm tra số lượng đáp án đúng khi có thay đổi", () => {
  const empty = new Set();
  const one = new Set(["a"]);
  const two = new Set(["a", "b"]);

  for (const type of ["SINGLE_CHOICE", "MULTIPLE_CHOICE"]) {
    assert.deepEqual(planCorrectAnswerChanges(type, empty, createCorrectAnswerDraft(type, empty)).changes, []);
    assert.match(planCorrectAnswerChanges(type, one, empty).error, /đáp án/);
  }
  assert.match(planCorrectAnswerChanges("SINGLE_CHOICE", one, two).error, /đúng một/);
});

test("khi lưu lại sau lỗi, chỉ gửi các thay đổi chưa thành công", () => {
  const draftIds = new Set(["b"]);
  assert.deepEqual(planCorrectAnswerChanges("SINGLE_CHOICE", new Set(["a"]), draftIds).changes, [
    { id: "b", isCorrect: true },
    { id: "a", isCorrect: false },
  ]);
  assert.deepEqual(planCorrectAnswerChanges("SINGLE_CHOICE", new Set(["a", "b"]), draftIds).changes, [
    { id: "a", isCorrect: false },
  ]);
});

test("bỏ qua thay đổi đáp án đúng cho loại câu hỏi khác hoặc thiếu loại", () => {
  for (const type of ["TEXT_INPUT", "MATCHING", "ORDERING", undefined]) {
    assert.deepEqual(planCorrectAnswerChanges(type, new Set(["a"]), new Set(["b"])).changes, []);
  }
});
