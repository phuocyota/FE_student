import test from "node:test";
import assert from "node:assert/strict";
import { submitGoldenBellAnswer } from "../src/api/goldenBell.js";
import {
  getGoldenBellClockOffset,
  getGoldenBellRemainingSeconds,
  isGoldenBellQuestionAwaitingStart,
  shouldApplyGoldenBellRoomState,
} from "../src/utils/goldenBellRoomSync.js";

const createdAt = "2026-12-07T07:00:00.000Z";
const room = { roomId: "123456", createdAt, revision: 7 };

test("bỏ snapshot có revision thấp hơn của cùng phiên phòng", () => {
  assert.equal(shouldApplyGoldenBellRoomState(room, { code: room.roomId, createdAt, revision: 6 }), false);
  assert.equal(shouldApplyGoldenBellRoomState(room, { ...room }), true);
  assert.equal(shouldApplyGoldenBellRoomState(room, { ...room, revision: 8 }), true);
});

test("nhận snapshot đầu tiên, phòng khác hoặc phiên mới dùng lại cùng mã", () => {
  assert.equal(shouldApplyGoldenBellRoomState(null, room), true);
  assert.equal(shouldApplyGoldenBellRoomState(room, { ...room, roomId: "654321", revision: 1 }), true);
  assert.equal(shouldApplyGoldenBellRoomState(room, { ...room, createdAt: "2026-12-07T08:00:00.000Z", revision: 1 }), true);
});

test("revision thiếu được coi là 0", () => {
  const legacyRoom = { roomId: room.roomId, createdAt };
  assert.equal(shouldApplyGoldenBellRoomState(legacyRoom, { ...legacyRoom }), true);
  assert.equal(shouldApplyGoldenBellRoomState(legacyRoom, room), true);
  assert.equal(shouldApplyGoldenBellRoomState(room, legacyRoom), false);
});

test("offset có dấu theo đồng hồ máy khách và bằng 0 khi thiếu timestamp hợp lệ", () => {
  const serverMs = Date.parse(createdAt);
  assert.equal(getGoldenBellClockOffset(createdAt, serverMs + 30_000), -30_000);
  assert.equal(getGoldenBellClockOffset(createdAt, serverMs - 30_000), 30_000);
  assert.equal(getGoldenBellClockOffset("invalid", serverMs), 0);
  assert.equal(getGoldenBellClockOffset(undefined, serverMs), 0);
});

test("hai máy có giờ hệ thống khác nhau đếm cùng số giây còn lại", () => {
  const questionRoom = {
    ...room,
    currentQuestion: { id: "q1" },
    questionStartedAt: createdAt,
    questionDurationSeconds: 20,
  };
  const startedAtMs = Date.parse(createdAt);
  const sample = "2026-12-07T07:00:03.000Z";
  for (const skewMs of [-45_000, 90_000]) {
    const clientSampleMs = Date.parse(sample) + skewMs;
    const offset = getGoldenBellClockOffset(sample, clientSampleMs);
    assert.equal(getGoldenBellRemainingSeconds(questionRoom, offset, startedAtMs + 6_250 + skewMs), 14);
    assert.equal(getGoldenBellRemainingSeconds(questionRoom, offset, startedAtMs + 20_000 + skewMs), 0);
  }
});

test("đếm ngược dừng khi câu đóng hoặc phòng kết thúc và hỗ trợ phòng cũ", () => {
  const question = { currentQuestion: { id: "q1" }, questionStartedAt: createdAt };
  const now = Date.parse(createdAt);
  assert.equal(getGoldenBellRemainingSeconds({}, 0, now), 0);
  assert.equal(getGoldenBellRemainingSeconds({ ...question, questionEndedAt: createdAt }, 0, now), 0);
  assert.equal(getGoldenBellRemainingSeconds({ ...question, status: "FINISHED" }, 0, now), 0);
  assert.equal(getGoldenBellRemainingSeconds({ ...question, status: "EXPIRED" }, 0, now), 0);
  assert.equal(getGoldenBellRemainingSeconds({ ...question, questionStartedAt: undefined }, 0, now), 20);
  assert.equal(getGoldenBellRemainingSeconds(question, 0, now - 1500), 20);
});

test("câu hỏi chờ bắt đầu giữ nguyên thời lượng cho tới khi server đặt giờ", () => {
  const waiting = { currentQuestion: { id: "q1" }, questionAwaitingStart: true };
  const now = Date.parse(createdAt) + 60_000;
  assert.equal(isGoldenBellQuestionAwaitingStart(waiting), true);
  assert.equal(getGoldenBellRemainingSeconds(waiting, 0, now), 20);
  const customDuration = { ...waiting, questionStartedAt: "invalid", questionDurationSeconds: 15 };
  assert.equal(isGoldenBellQuestionAwaitingStart(customDuration), true);
  assert.equal(getGoldenBellRemainingSeconds(customDuration, 30_000, now), 15);

  const started = { ...waiting, questionStartedAt: createdAt };
  assert.equal(isGoldenBellQuestionAwaitingStart(started), false);
  assert.equal(getGoldenBellRemainingSeconds(started, 0, Date.parse(createdAt) + 6_250), 14);
});

test("chỉ câu đang mở với cờ true mới chờ bắt đầu", () => {
  const waiting = { currentQuestion: { id: "q1" }, questionAwaitingStart: true };
  assert.equal(isGoldenBellQuestionAwaitingStart(undefined), false);
  assert.equal(isGoldenBellQuestionAwaitingStart({ ...waiting, currentQuestion: null }), false);
  assert.equal(isGoldenBellQuestionAwaitingStart({ ...waiting, questionAwaitingStart: undefined }), false);
  assert.equal(isGoldenBellQuestionAwaitingStart({ ...waiting, questionAwaitingStart: "true" }), false);
  assert.equal(isGoldenBellQuestionAwaitingStart({ ...waiting, questionAwaitingStart: false }), false);
  assert.equal(isGoldenBellQuestionAwaitingStart({ ...waiting, questionEndedAt: createdAt }), false);
  assert.equal(isGoldenBellQuestionAwaitingStart({ ...waiting, status: "FINISHED" }), false);
  assert.equal(isGoldenBellQuestionAwaitingStart({ ...waiting, status: "EXPIRED" }), false);
});

const submission = { roomId: room.roomId, studentId: "s1", questionNo: 2, questionId: "q2", answerId: "a1" };

const mockSocket = (timeoutMs, error, response) => ({
  connected: true,
  timeout(ms) {
    assert.equal(ms, timeoutMs);
    return this;
  },
  emit(event, payload, ack) {
    assert.equal(event, "golden-bell:answer");
    assert.deepEqual(payload, submission);
    ack(error, response);
  },
});

test("gửi đúng payload đáp án và trả về ACK của server", async () => {
  const response = { ok: true, student: { id: "s1", status: "passed" }, revision: 8, serverNow: createdAt };
  assert.deepEqual(await submitGoldenBellAnswer(mockSocket(8000, null, response), { ...submission, students: [] }), response);
});

test("dịch lỗi server, từ chối ACK sai học sinh và dùng thông báo riêng khi timeout", async () => {
  await assert.rejects(submitGoldenBellAnswer(mockSocket(8000, null, { ok: false, message: "Question not started" }), submission), {
    message: "Chờ giáo viên bắt đầu tính giờ.",
  });
  await assert.rejects(submitGoldenBellAnswer(mockSocket(8000, null, { ok: false, message: "Question closed" }), submission), {
    message: "Đã hết thời gian trả lời câu hỏi này.",
  });
  await assert.rejects(submitGoldenBellAnswer(mockSocket(8000, null, { ok: false, message: "Already answered" }), submission), {
    message: "Bạn đã chốt đáp án cho câu này.",
  });
  await assert.rejects(submitGoldenBellAnswer(mockSocket(8000, null, { ok: true, student: { id: "s2" } }), submission), {
    message: "Máy chủ chưa xác nhận đáp án.",
  });
  await assert.rejects(submitGoldenBellAnswer(mockSocket(10, new Error("timeout")), submission, { timeoutMs: 10 }), {
    message: "Chưa nhận được xác nhận từ máy chủ, vui lòng chọn lại.",
  });
});
