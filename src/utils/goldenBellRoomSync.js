import { GOLDEN_BELL_QUESTION_SECONDS } from "./goldenBellAnswerReveal.js";

export const shouldApplyGoldenBellRoomState = (currentRoom, incomingRoom) =>
  !currentRoom ||
  (currentRoom.roomId || currentRoom.code) !== (incomingRoom.roomId || incomingRoom.code) ||
  currentRoom.createdAt !== incomingRoom.createdAt ||
  (incomingRoom.revision ?? 0) >= (currentRoom.revision ?? 0);

export const getGoldenBellClockOffset = (serverNowIso, clientNowMs) => {
  const serverNowMs = Date.parse(serverNowIso ?? "");
  return Number.isFinite(serverNowMs) && Number.isFinite(clientNowMs)
    ? serverNowMs - clientNowMs
    : 0;
};

export const getGoldenBellServerTime = (clockOffset = 0, clientNowMs = Date.now()) =>
  clientNowMs + clockOffset;

export const isGoldenBellQuestionAwaitingStart = (room) =>
  Boolean(room?.currentQuestion) &&
  room.questionAwaitingStart === true &&
  !Number.isFinite(Date.parse(room.questionStartedAt || "")) &&
  !room.questionEndedAt &&
  room.status !== "FINISHED" &&
  room.status !== "EXPIRED";

export const getGoldenBellRemainingSeconds = (room, clockOffset = 0, clientNowMs = Date.now()) => {
  if (!room?.currentQuestion || room.questionEndedAt || room.status === "FINISHED" || room.status === "EXPIRED") return 0;

  const durationSeconds = room.questionDurationSeconds || GOLDEN_BELL_QUESTION_SECONDS;
  const startedAt = Date.parse(room.questionStartedAt || "");
  if (!Number.isFinite(startedAt)) return durationSeconds;

  const serverNow = getGoldenBellServerTime(clockOffset, clientNowMs);
  const remaining = Math.ceil((startedAt + durationSeconds * 1000 - serverNow) / 1000);
  return Math.min(durationSeconds, Math.max(0, remaining));
};
