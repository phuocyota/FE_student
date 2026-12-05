import assert from "node:assert/strict";
import { test } from "node:test";
import { formatScore } from "../src/utils/formatScore.js";

test("định dạng sai số dấu chấm động trong điểm thi", () => {
  const total = Array.from({ length: 9 }, () => 10 / 9).reduce((sum, points) => sum + points, 0);
  assert.ok(total < 10);
  assert.equal(formatScore(total), "10");
  assert.equal(formatScore("9.9999999999"), "10");
  assert.equal(formatScore(10.0000000001), "10");
});

test("định dạng điểm lẻ và giữ hai chữ số cho điểm trung bình", () => {
  assert.equal(formatScore(8.5), "8,5");
  assert.equal(formatScore(8.126), "8,13");
  assert.equal(formatScore("8.5", { fixedDecimals: true }), "8,50");
  assert.equal(formatScore(0), "0");
  assert.equal(formatScore(null, { fixedDecimals: true }), "0");
  assert.equal(formatScore("invalid"), "0");
});
