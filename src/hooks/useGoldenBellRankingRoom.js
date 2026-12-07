import { useCallback, useEffect, useRef, useState } from "react";
import { createAppSocket } from "../api/socket";
import { getQuestionBankDetail } from "../api/questionBank";
import useGoldenBellWinnerCompletion from "./useGoldenBellWinnerCompletion";
import { hasTeacherRankingSession, rankingCacheKey, updatePodiumSelection, withEliminationHistory } from "../utils/goldenBellRanking";
import { applyLocalPodium, localPodiumKey, readLocalPodiumRoom, rememberPodiumResult } from "../utils/goldenBellLocalPodium";
import { readPodiumDraft, writePodiumDraft } from "../utils/goldenBellPodiumDraft";
import { submitGoldenBellPodiumResult } from "../api/goldenBellPodium";
import { getGoldenBellClockOffset, getGoldenBellServerTime, shouldApplyGoldenBellRoomState } from "../utils/goldenBellRoomSync";

const readRoom = (roomId, snapshot, canManage) => {
  const draft = canManage ? readPodiumDraft(roomId) : null;
  if (draft) return draft.room;
  const localResult = readLocalPodiumRoom(roomId);
  if (localResult) return localResult;
  const keys = [rankingCacheKey(roomId), `golden_bell_room_${roomId}`];
  for (const key of keys) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (saved && Array.isArray(saved.students)) return applyLocalPodium(saved);
    } catch { /* Ignore damaged cached snapshots. */ }
  }
  return snapshot?.roomId === roomId ? applyLocalPodium(snapshot) : { roomId, code: roomId, students: [], questionNo: 0 };
};

export default function useGoldenBellRankingRoom(roomId, snapshot, canManage, previewRoom, initialClockOffset = 0) {
  const [room, setRoom] = useState(() => previewRoom ?? readRoom(roomId, snapshot, canManage));
  const [connection, setConnection] = useState(previewRoom ? "connected" : "connecting");
  const [error, setError] = useState("");
  const [clockOffset, setClockOffset] = useState(initialClockOffset);
  const [initialDraft] = useState(() => canManage ? readPodiumDraft(roomId) : null);
  const [submissionState, setSubmissionState] = useState(initialDraft?.finalized ? "sent" : "idle");
  const [hasDraftChanges, setHasDraftChanges] = useState(Boolean(initialDraft && !initialDraft.finalized));
  const draftRef = useRef(initialDraft && !initialDraft.finalized ? initialDraft.room : null);
  const submittingRef = useRef(false);
  const socketRef = useRef(null);
  const roomRef = useRef(room);
  const cachedSnapshotRef = useRef(null);

  const updateClock = useCallback((incomingRoom) => {
    if (incomingRoom.serverNow !== roomRef.current.serverNow) {
      setClockOffset(getGoldenBellClockOffset(incomingRoom.serverNow, Date.now()));
    }
  }, []);

  useGoldenBellWinnerCompletion({
    room, socketRef, connection, enabled: canManage && hasTeacherRankingSession(),
    onFinished: (finished) => {
      if (!shouldApplyGoldenBellRoomState(roomRef.current, finished)) return;
      updateClock(finished);
      const next = applyLocalPodium(finished);
      roomRef.current = next;
      setRoom(next);
      setError("");
    },
    onError: (failure) => setError(failure.message),
  });

  const choosePodiumRank = useCallback((rank, studentId) => {
    try {
      if (submittingRef.current || submissionState === "sent") return;
      if (!canManage || !hasTeacherRankingSession()) throw new Error("Chỉ giáo viên được chọn thứ hạng.");
      const current = roomRef.current;
      const next = updatePodiumSelection(current, rank, studentId, getGoldenBellServerTime(clockOffset));
      roomRef.current = next;
      draftRef.current = next;
      setRoom(next);
      setHasDraftChanges(true);
      setError("");
    } catch (selectionError) {
      setError(selectionError.message || "Không thể lưu lựa chọn. Vui lòng thử lại.");
    }
  }, [canManage, clockOffset, submissionState]);

  const submitPodium = useCallback(async () => {
    if (submittingRef.current || !draftRef.current) return;
    if (!canManage || !hasTeacherRankingSession()) {
      setError("Chỉ giáo viên được gửi kết quả.");
      return;
    }
    submittingRef.current = true;
    setSubmissionState("sending");
    setError("");
    try {
      const result = await submitGoldenBellPodiumResult(socketRef.current, draftRef.current);
      if (shouldApplyGoldenBellRoomState(roomRef.current, result)) {
        roomRef.current = result;
        setRoom(result);
      }
      draftRef.current = null;
      setHasDraftChanges(false);
      setSubmissionState("sent");
      try {
        rememberPodiumResult(result);
        writePodiumDraft(result, true);
      } catch { setError("Đã gửi kết quả lên sân thi đấu nhưng không lưu được trên trình duyệt."); }
    } catch (failure) {
      setSubmissionState("error");
      setError(failure.message);
    } finally { submittingRef.current = false; }
  }, [canManage]);

  useEffect(() => {
    if (!hasDraftChanges || room.status !== "FINISHED" || connection !== "connected") return;
    const timer = window.setTimeout(() => { void submitPodium(); }, Math.max(0, Date.parse(room.endedAt) + 60_000 - getGoldenBellServerTime(clockOffset)));
    return () => window.clearTimeout(timer);
  }, [clockOffset, connection, hasDraftChanges, room.status, room.endedAt, submitPodium]);

  useEffect(() => {
    if (!hasDraftChanges) return;
    const timer = window.setTimeout(() => {
      if (draftRef.current) {
        try { writePodiumDraft(draftRef.current); }
        catch { setError("Không lưu được bản chỉnh sửa trên trình duyệt. Hãy chốt và gửi trước khi rời trang."); }
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [room, hasDraftChanges]);

  useEffect(() => {
    if (previewRoom) return;
    const key = rankingCacheKey(roomId);
    const acceptRoom = (next, fromLiveState = false) => {
      const previous = roomRef.current;
      if (!next || (next.roomId || next.code) !== roomId ||
          !shouldApplyGoldenBellRoomState(previous, next)) return;
      if (fromLiveState) updateClock(next);

      const sameSession = previous.createdAt === next.createdAt;
      const ended = next.status === "FINISHED" || next.status === "EXPIRED";
      const merged = withEliminationHistory(sameSession ? previous : null, {
        ...(sameSession ? previous : {}), ...next,
        podiumSelections: next.podiumSelections ?? (sameSession ? previous.podiumSelections : undefined),
        students: ended && sameSession && !next.students?.length ? previous.students : (next.students || []),
        questionNo: ended && sameSession ? next.questionNo || previous.questionNo : next.questionNo,
      });
      const updated = draftRef.current && draftRef.current.endedAt === merged.endedAt
        ? { ...merged, podiumSelections: draftRef.current.podiumSelections }
        : applyLocalPodium(merged);
      roomRef.current = updated;
      setRoom(updated);
    };
    const handleRoomState = (next) => acceptRoom(next, true);
    const handleStorage = (event) => {
      if (event.key === localPodiumKey(roomId)) {
        if (!draftRef.current) {
          roomRef.current = applyLocalPodium(roomRef.current);
          setRoom(roomRef.current);
        }
        return;
      }
      if (event.key !== key && event.key !== `golden_bell_room_${roomId}`) return;
      try { if (event.newValue) acceptRoom(JSON.parse(event.newValue)); } catch { /* Ignore malformed cross-tab updates. */ }
    };
    window.addEventListener("storage", handleStorage);

    const socket = createAppSocket(sessionStorage.getItem("teacherAccessToken") || undefined);
    socketRef.current = socket;
    let disposed = false;
    const handleConnect = () => {
      setConnection("connecting");
      socket.timeout(8000).emit("golden-bell:join", { roomId }, (joinError, response) => {
        if (disposed) return;
        if (joinError) setError("Chưa nhận được phản hồi phòng. Đang hiển thị dữ liệu đã lưu.");
        else if (response?.ok === false) setError(response.message || "Không tìm thấy phòng đang hoạt động. Đang hiển thị kết quả đã lưu.");
        else {
          setConnection("connected");
          setError("");
          if (response?.hasPodiumResult && response.room?.status === "FINISHED") {
            handlePodiumResult({ roomId, room: response.room });
          } else if (response?.room) {
            // A finished-room join can return a stored snapshot stamped when the room ended.
            acceptRoom(response.room, response.room.status !== "FINISHED");
          }
        }
      });
    };
    const handleDisconnect = () => setConnection("disconnected");
    const handlePodiumResult = (payload) => {
      if (payload?.roomId !== roomId || payload.room?.status !== "FINISHED") return;
      if (draftRef.current || !shouldApplyGoldenBellRoomState(roomRef.current, payload.room)) return;
      let result = payload.room;
      try { result = rememberPodiumResult(result); } catch { /* Show live results even if storage is full. */ }
      acceptRoom(result);
    };
    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleDisconnect);
    socket.on("golden-bell:room-state", handleRoomState);
    socket.on("golden-bell:podium-result", handlePodiumResult);
    return () => {
      disposed = true;
      if (draftRef.current) {
        try { writePodiumDraft(draftRef.current); } catch { /* Retain the in-memory draft if storage is unavailable. */ }
      }
      window.removeEventListener("storage", handleStorage);
      socket.emit("golden-bell:leave", { roomId });
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleDisconnect);
      socket.off("golden-bell:room-state", handleRoomState);
      socket.off("golden-bell:podium-result", handlePodiumResult);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomId, previewRoom, updateClock]);

  useEffect(() => {
    if (previewRoom) return;
    const snapshot = { ...room };
    delete snapshot.podiumSelections;
    const previous = cachedSnapshotRef.current;
    if (previous && Object.keys(snapshot).length === Object.keys(previous).length && Object.keys(snapshot).every((key) => snapshot[key] === previous[key])) return;
    const timer = window.setTimeout(() => {
      const key = rankingCacheKey(roomId);
      try {
        const json = JSON.stringify(snapshot);
        if (localStorage.getItem(key) !== json) localStorage.setItem(key, json);
        cachedSnapshotRef.current = snapshot;
      } catch { /* Keep viewing if the cache is full. */ }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [room, roomId, previewRoom]);

  useEffect(() => {
    if (previewRoom || !room.questionBankId || room.questionBankName) return;
    let cancelled = false;
    getQuestionBankDetail(room.questionBankId, sessionStorage.getItem("teacherAccessToken") || undefined)
      .then((response) => {
        const data = response?.data?.data || response?.data || response;
        if (!cancelled && roomRef.current.questionBankId === room.questionBankId && (data?.name || data?.title)) {
          roomRef.current = { ...roomRef.current, questionBankName: data.title || data.name };
          setRoom(roomRef.current);
        }
      }).catch(() => {});
    return () => { cancelled = true; };
  }, [room.questionBankId, room.questionBankName, previewRoom]);

  return { room, clockOffset, connection, error, choosePodiumRank, submitPodium, submissionState, hasDraftChanges };
}
