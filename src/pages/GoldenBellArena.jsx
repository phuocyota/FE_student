import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Bell, CheckCircle2, Gift, Users } from "lucide-react";
import { useParams } from "react-router-dom";
import { buildAssetUrl } from "../api/client";
import { createAppSocket } from "../api/socket";
import GoldenBellArenaCelebration from "../components/GoldenBellArena/GoldenBellArenaCelebration";
import GoldenBellArenaStudentCard from "../components/GoldenBellArena/GoldenBellArenaStudentCard";
import useGoldenBellSeating from "../hooks/useGoldenBellSeating";
import { orderSeatedStudents } from "../utils/goldenBellSeating";
import "./GoldenBellArena.css";
import { getGoldenBellWinner } from "../utils/goldenBellWinner";
import { getGoldenBellRanking } from "../utils/goldenBellRanking";
import RankingPodium from "../components/GoldenBellRanking/RankingPodium";
import { applyLocalPodium, localPodiumKey, readLocalPodiumRoom, rememberPodiumResult } from "../utils/goldenBellLocalPodium";
import {
  buildContentChain,
  getQuestionAnswerOptions,
} from "../utils/questionContent";
import {
  GOLDEN_BELL_QUESTION_SECONDS,
  getDisplayedGoldenBellStudents,
  isGoldenBellAnswerRevealed,
  requireGoldenBellAnswerReveal,
} from "../utils/goldenBellAnswerReveal";

import useGoldenBellClock from "../hooks/useGoldenBellClock";
import { getGoldenBellClockOffset, getGoldenBellRemainingSeconds, isGoldenBellQuestionAwaitingStart, shouldApplyGoldenBellRoomState } from "../utils/goldenBellRoomSync";

const QUESTION_SECONDS = GOLDEN_BELL_QUESTION_SECONDS;

const toArray = (value) => {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
};

const createEmptyRoom = (roomId) => ({
  roomId,
  code: roomId,
  currentQuestion: null,
  questionNo: 0,
  usedQuestionIds: [],
  students: [],
});

const GoldenBellArena = ({ previewRoom }) => {
  const { id } = useParams();
  const roomId = previewRoom?.roomId || (id || "").trim().toUpperCase();
  const [room, setRoom] = useState(() => previewRoom || readLocalPodiumRoom(roomId) || createEmptyRoom(roomId));
  const [socketStatus, setSocketStatus] = useState(previewRoom ? "connected" : "connecting");
  const [roomError, setRoomError] = useState("");
  const [clockOffset, setClockOffset] = useState(0);
  const isBoardRoom = room.roomMode === "BOARD";
  const isAwaitingStart = isGoldenBellQuestionAwaitingStart(room);
  const now = useGoldenBellClock(!previewRoom && Boolean(room.currentQuestion) && !room.questionEndedAt && !isAwaitingStart);
  const remainingSeconds = previewRoom && !isAwaitingStart ? QUESTION_SECONDS : getGoldenBellRemainingSeconds(room, clockOffset, now);
  const roomRef = useRef(room);
  const clockSampleRef = useRef(null);
  const socketRef = useRef(null);
  const mainRef = useRef(null);
  const questionCardRef = useRef(null);

  // The arena reveals the answer and the current question's results only when the teacher presses the reveal button.
  const revealRoom = useMemo(
    () => requireGoldenBellAnswerReveal({ ...room, students: toArray(room.students) }),
    [room]
  );
  const students = useMemo(() => getDisplayedGoldenBellStudents(revealRoom), [revealRoom]);
  const seating = useGoldenBellSeating(roomId, !previewRoom && !isBoardRoom);
  const seatedStudents = useMemo(() => orderSeatedStudents(students, seating), [students, seating]);
  const ranking = useMemo(() => getGoldenBellRanking(room), [room]);
  const winner = room.status === "FINISHED" ? ranking.find((student) => student.isWinner) : getGoldenBellWinner(revealRoom);
  const activeCount = students.filter(
    (student) => student.status !== "eliminated"
  ).length;
  const eliminatedCount = students.filter(
    (student) => student.status === "eliminated"
  ).length;
  const questionContent = useMemo(
    () => buildContentChain(room.currentQuestion),
    [room.currentQuestion]
  );
  const answers = useMemo(() => {
    return getQuestionAnswerOptions(room.currentQuestion);
  }, [room.currentQuestion]);
  const questionEndedAt = room.questionEndedAt;
  const showAnswer = isGoldenBellAnswerRevealed(revealRoom);
  const fitQuestion = Boolean(id && !previewRoom && room.currentQuestion && room.status !== "FINISHED" && room.status !== "EXPIRED");
  const urgentTimer = !isAwaitingStart && Boolean(room.currentQuestion && remainingSeconds <= 5);

  useLayoutEffect(() => {
    if (!fitQuestion) return;

    const main = mainRef.current;
    const card = questionCardRef.current;
    const desktop = window.matchMedia("(min-width: 900px)");
    let frame;

    const fitContent = () => {
      main.style.removeProperty("--arena-content-scale");
      if (!desktop.matches || card.offsetHeight <= main.clientHeight) return;

      // Tìm cỡ lớn nhất vừa chiều cao thực tế, kể cả khi ảnh đã tải xong.
      let lower = 0;
      let upper = 1;
      for (let step = 0; step < 7; step += 1) {
        const scale = (lower + upper) / 2;
        main.style.setProperty("--arena-content-scale", scale);
        if (card.offsetHeight <= main.clientHeight) lower = scale;
        else upper = scale;
      }
      main.style.setProperty("--arena-content-scale", lower);
    };

    const scheduleFit = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(fitContent);
    };
    const observer = new ResizeObserver(scheduleFit);
    observer.observe(main);
    card.addEventListener("load", scheduleFit, true);
    fitContent();

    return () => {
      observer.disconnect();
      card.removeEventListener("load", scheduleFit, true);
      window.cancelAnimationFrame(frame);
      main.style.removeProperty("--arena-content-scale");
    };
  }, [fitQuestion, questionContent, answers, showAnswer, isBoardRoom]);

  useEffect(() => {
    if (previewRoom) return;
    const socket = createAppSocket();
    socketRef.current = socket;
    let disposed = false;

    const handleConnect = () => {
      setSocketStatus("connected");
      if (!roomId) {
        setRoomError("Thiếu mã phòng thi đấu.");
        return;
      }

      socket.emit("golden-bell:join", { roomId }, (response) => {
        if (disposed) return;
        if (response?.ok === false) {
          setRoomError("Không tìm thấy phòng hoặc phòng đã kết thúc.");
        } else {
          setRoomError("");
          if (response?.hasPodiumResult && response.room?.status === "FINISHED" && response.room.roomMode !== "BOARD") {
            handlePodiumResult({ roomId, room: response.room });
          } else if (response?.room) handleRoomState(response.room);
        }
      });
    };

    const handleDisconnect = () => {
      setSocketStatus("disconnected");
    };

    const handleRoomState = (nextRoom, fromSocket = true) => {
      const previousRoom = roomRef.current;
      if (!nextRoom || (nextRoom.roomId || nextRoom.code) !== roomId ||
          !shouldApplyGoldenBellRoomState(previousRoom, nextRoom)) return;

      if (fromSocket && nextRoom.serverNow !== clockSampleRef.current) {
        clockSampleRef.current = nextRoom.serverNow;
        setClockOffset(getGoldenBellClockOffset(nextRoom.serverNow, Date.now()));
      }

      const ended = nextRoom.status === "FINISHED" || nextRoom.status === "EXPIRED";
      const sameSession = previousRoom.createdAt === nextRoom.createdAt;
      setRoomError(ended
        ? nextRoom.status === "EXPIRED" ? "Phòng đã hết hạn sau 24 giờ." : "Giáo viên đã kết thúc phòng thi đấu."
        : "");

      const normalizedRoom = ended
        ? {
            ...(sameSession ? previousRoom : createEmptyRoom(roomId)),
            ...nextRoom,
            students: nextRoom.students?.length || !sameSession ? toArray(nextRoom.students) : previousRoom.students,
            questionNo: nextRoom.questionNo || (sameSession ? previousRoom.questionNo : 0),
            questionEndedAt: nextRoom.questionEndedAt || new Date().toISOString(),
          }
        : {
            ...createEmptyRoom(roomId),
            ...nextRoom,
            students: toArray(nextRoom.students),
            usedQuestionIds: toArray(nextRoom.usedQuestionIds),
          };
      const nextState = ended && normalizedRoom.roomMode !== "BOARD" ? applyLocalPodium(normalizedRoom) : normalizedRoom;
      roomRef.current = nextState;
      setRoom(nextState);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleDisconnect);
    socket.on("golden-bell:room-state", handleRoomState);
    const handlePodiumResult = (payload) => {
      if (payload?.roomId !== roomId || payload.room?.status !== "FINISHED") return;
      if (payload.room.roomMode === "BOARD" || roomRef.current.roomMode === "BOARD") return;
      if (!shouldApplyGoldenBellRoomState(roomRef.current, payload.room)) return;
      let result = payload.room;
      try { result = rememberPodiumResult(result); } catch { /* Keep the live result if browser storage is full. */ }
      handleRoomState(result);
    };
    socket.on("golden-bell:podium-result", handlePodiumResult);
    const handleLocalPodium = (event) => {
      if (event.key !== localPodiumKey(roomId) || roomRef.current.roomMode === "BOARD") return;
      const previous = roomRef.current;
      const saved = readLocalPodiumRoom(roomId);
      // The arena may have missed the final room event while disconnected.
      if (saved && previous.status !== "FINISHED" && previous.status !== "EXPIRED") {
        handleRoomState(saved, false);
        return;
      }
      const nextRoom = applyLocalPodium(previous);
      roomRef.current = nextRoom;
      setRoom(nextRoom);
    };
    window.addEventListener("storage", handleLocalPodium);

    return () => {
      disposed = true;
      if (roomId) socket.emit("golden-bell:leave", { roomId });
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleDisconnect);
      socket.off("golden-bell:room-state", handleRoomState);
      socket.off("golden-bell:podium-result", handlePodiumResult);
      window.removeEventListener("storage", handleLocalPodium);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomId, previewRoom]);

  const renderContent = (chain, className = "") => {
    if (!chain.length) return null;

    return chain.map((item) => {
      if (item.contentType === "TEXT") {
        return (
          <p key={item.id} className={className}>
            {item.content}
          </p>
        );
      }

      if (item.contentType === "IMAGE") {
        return (
          <img
            key={item.id}
            src={buildAssetUrl(item.content)}
            alt=""
            className="arena-content-image"
          />
        );
      }

      if (item.contentType === "AUDIO") {
        return (
          <audio
            key={item.id}
            controls
            src={buildAssetUrl(item.content)}
            className="w-full"
          />
        );
      }

      return null;
    });
  };

  return (
    <div className={`arena-page min-h-screen bg-gradient-to-b from-green-50 via-gray-100 to-white text-gray-900 ${room.status === "FINISHED" ? "arena-page--finished" : ""}`}>
      {!previewRoom && !isBoardRoom && <GoldenBellArenaCelebration room={room} roomId={roomId} />}
      {room.status === "FINISHED" && <p role="status" className="bg-green-100 px-4 py-3 text-center font-bold text-green-800">Phòng thi đã kết thúc.</p>}
      {!isBoardRoom && room.status === "FINISHED" && <div className="mx-auto w-full max-w-5xl px-4 py-6" aria-live="polite"><RankingPodium ranking={ranking} /></div>}
      <div className={`arena-shell${fitQuestion ? " arena-shell--fit" : ""}`}>
        <header className="arena-header text-center">
          <div>
            <div className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wide text-green-700 sm:text-sm">
              <Bell size={18} />
              Đấu trường kiến thức Rung chuông vàng
            </div>
            <h1 className="arena-title font-bold tracking-tight text-gray-900">
              {isBoardRoom ? "Sàn thi đấu bảng đen" : "Sàn thi đấu trực tuyến"}
            </h1>
            {isBoardRoom && socketStatus !== "connected" && (
              <p role="status" className="mt-1 text-sm font-bold text-amber-800">
                {socketStatus === "connecting" ? "Đang kết nối" : "Mất kết nối"}
              </p>
            )}
          </div>

          <div className={`arena-status grid gap-2 text-center sm:gap-3 ${isBoardRoom ? "grid-cols-1" : "grid-cols-2"}`}>
            <div className="arena-status-item rounded-xl border border-green-200 bg-white shadow-sm">
              <p className="text-xs font-bold uppercase text-gray-500">Câu hiện tại</p>
              <p className="text-2xl font-black text-green-700">
                {room.questionNo || 0}
              </p>
            </div>
            {!isBoardRoom && <div className="arena-status-item rounded-xl border border-yellow-200 bg-yellow-50 shadow-sm">
              <p className="text-xs font-bold uppercase text-gray-500">Cứu trợ</p>
              <p className="flex items-center justify-center gap-2 text-sm font-bold text-yellow-700">
                <Gift size={16} />
                Sẵn sàng
              </p>
            </div>}
          </div>
          <div
            className={`arena-timer${urgentTimer ? " arena-timer--urgent" : ""}`}
            data-counting={urgentTimer && remainingSeconds > 0 && !questionEndedAt}
          >
            <p className="text-xs font-bold uppercase tracking-wide">{isAwaitingStart ? "Chờ bắt đầu" : "Đồng hồ"}</p>
            <p className="arena-timer-value font-black">
              00:{String(remainingSeconds).padStart(2, "0")}
            </p>
          </div>
        </header>
        <main ref={mainRef} className={`arena-main${isBoardRoom ? " arena-main--board" : ""}`}>
          <section ref={questionCardRef} aria-label="Nội dung câu hỏi" className="arena-card arena-question-card rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="arena-category inline-flex rounded-md bg-yellow-400 px-3 py-1.5 text-xs font-black uppercase tracking-wide text-gray-900">
              Lĩnh vực: Trắc nghiệm
            </div>

            {room.currentQuestion ? (
              <div className={`arena-question-body ${questionContent.some((item) => item.contentType === "IMAGE" || item.contentType === "AUDIO") ? "arena-question-body--media" : ""}`}>
                <div className="arena-question-stage">
                  <div className="arena-question-text">
                    {renderContent(
                      questionContent.filter((item) => item.contentType === "TEXT"),
                      "arena-question-paragraph"
                    )}
                  </div>
                  {questionContent.some((item) => item.contentType === "IMAGE" || item.contentType === "AUDIO") && (
                    <div className="arena-question-media">
                      {questionContent.filter((item) => item.contentType !== "TEXT").map((item) => (
                        <div key={item.id} className={`arena-media-item ${item.contentType === "AUDIO" ? "arena-media-item--audio" : ""}`}>{renderContent([item])}</div>
                      ))}
                    </div>
                  )}
                </div>

                <div className={`arena-answers ${answers.length > 2 ? "arena-answers--multiple" : ""}`}>
                  {answers.map((answer, index) => {
                    const showCorrectAnswer = showAnswer && answer.isCorrect;
                    const answerContent = buildContentChain(answer);
                    const answerImages = answerContent.filter((item) => item.contentType === "IMAGE");

                    return (
                      <div
                        key={answer.id}
                        className={`arena-answer rounded-xl border shadow-sm transition-colors ${
                          showCorrectAnswer
                            ? "arena-answer--correct border-green-500 bg-green-50 ring-2 ring-green-200"
                            : "border-gray-200 bg-white"
                        }`}
                      >
                        <div className="arena-answer-heading">
                          <span className={`arena-answer-letter ${showCorrectAnswer ? "text-green-700" : "text-gray-800"}`}>
                            {String.fromCharCode(65 + index)}.
                          </span>
                          <div className="arena-answer-content min-w-0 text-gray-800">
                            {renderContent(
                              answerContent.filter((item) => item.contentType !== "IMAGE"),
                              "arena-answer-text"
                            )}
                          </div>
                        </div>
                        {answerImages.length > 0 && (
                          <div className="arena-answer-media">
                            {renderContent(answerImages)}
                          </div>
                        )}
                        {showCorrectAnswer && (
                          <span className="arena-answer-correct-badge inline-flex items-center gap-1 rounded-full bg-green-600 text-xs font-bold text-white">
                            <CheckCircle2 size={12} aria-hidden="true" />
                            Đáp án đúng
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="arena-empty flex flex-col items-center justify-center text-center">
                <Bell className="mb-4 text-yellow-500" size={52} />
                <p className="text-2xl font-normal">
                  {roomError || "Chờ giáo viên phát câu hỏi"}
                </p>
                {!(isBoardRoom && room.status === "FINISHED") && (
                  <p className="mt-2 text-gray-500">
                    {roomError
                      ? "Vui lòng mở lại sân thi đấu từ bảng điều khiển giáo viên."
                      : `Màn hình sẽ cập nhật trực tiếp theo phòng ${room.code}.`}
                  </p>
                )}
              </div>
            )}
          </section>

          {!isBoardRoom && <section aria-label="Danh sách thí sinh" className="arena-card arena-students-card rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="arena-students-header flex flex-col gap-2 border-b border-gray-200 pb-3">
              <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-green-700">
                <Users size={18} />
                Thí sinh trong phòng
              </div>
              <div className="flex items-center gap-2 text-sm font-bold">
                <span className="text-gray-900">{activeCount}</span>
                <span className="text-gray-400">/</span>
                <span className="text-gray-900">{students.length}</span>
                <span className="text-gray-900">còn trụ</span>
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <span className="rounded border border-gray-200 bg-gray-100 px-2 py-1 text-gray-700">
                  Hạ bảng: {eliminatedCount}
                </span>
                <span className="rounded border border-blue-200 bg-blue-50 px-2 py-1 text-blue-700">
                  {socketStatus === "connected" ? "Trực tuyến" : socketStatus === "connecting" ? "Đang kết nối" : "Mất kết nối"}
                </span>
              </div>
            </div>

            {students.length === 0 ? (
              <div className="arena-empty flex flex-col items-center justify-center text-center text-gray-500">
                <Users className="mb-2 text-gray-400" size={30} />
                <p className="text-sm font-medium">Chưa có học sinh tham gia phòng.</p>
              </div>
            ) : (
              <div className={`arena-students-grid ${seating.isConfigured ? "arena-students-grid--seated" : ""}`} style={seating.isConfigured ? { "--seat-columns": seating.columns } : undefined}>
                {seatedStudents.map((student) => (
                    <GoldenBellArenaStudentCard
                      key={student.id}
                      student={student}
                      questionNo={room.questionNo}
                      isWinner={winner?.id === student.id}
                    />
                ))}
              </div>
            )}
          </section>}
        </main>
      </div>
    </div>
  );
};

export default GoldenBellArena;
