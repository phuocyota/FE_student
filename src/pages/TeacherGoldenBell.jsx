import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  ExternalLink,
  LayoutGrid,
  Loader2,
  LogOut,
  Play,
  PlusCircle,
  RotateCcw,
  Search,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { loginTeacher } from "../api/auth";
import { buildAssetUrl } from "../api/client";
import {
  getCurrentGoldenBellQuestionBank,
  getQuestionBankDetail,
  getQuestionBankOptions,
  getRandomQuestion,
} from "../api/questionBank";
import { createAppSocket } from "../api/socket";
import TeacherGoldenBellCelebration from "../components/TeacherGoldenBell/TeacherGoldenBellCelebration";
import GoldenBellNumberSeating from "../components/TeacherGoldenBell/GoldenBellNumberSeating";
import GoldenBellSeatingEditor from "../components/TeacherGoldenBell/GoldenBellSeatingEditor";
import { getGoldenBellWinner } from "../utils/goldenBellWinner";
import GoldenBellWinnerBadge from "../components/GoldenBell/GoldenBellWinnerBadge";
import StudentAvatar from "../components/GoldenBell/StudentAvatar";
import GuideLink from "../components/guide/GuideLink";
import { openGoldenBellRanking, podiumSelectionsKey, withEliminationHistory } from "../utils/goldenBellRanking";
import { reviveGoldenBellStudentOnServer } from "../api/goldenBell";
import { isWaitingAfterGoldenBellRevival } from "../utils/goldenBellRevival";
import useGoldenBellClock from "../hooks/useGoldenBellClock";
import { getGoldenBellClockOffset, getGoldenBellRemainingSeconds, getGoldenBellServerTime, isGoldenBellQuestionAwaitingStart, shouldApplyGoldenBellRoomState } from "../utils/goldenBellRoomSync";
import useGoldenBellWinnerCompletion from "../hooks/useGoldenBellWinnerCompletion";
import {
  GOLDEN_BELL_QUESTION_SECONDS,
  isGoldenBellAnswerPending,
  isGoldenBellAnswerRevealed,
  revealGoldenBellAnswer,
} from "../utils/goldenBellAnswerReveal";
import {
  buildContentChain,
  getQuestionAnswerOptions,
} from "../utils/questionContent";

const QUESTION_DIFFICULTIES = { EASY: "Câu dễ", HARD: "Câu khó" };
const ROOM_MODES = [
  { value: "ONLINE", label: "Phòng thi online", description: "Đồng hồ chạy ngay khi phát câu" },
  { value: "BOARD", label: "Phòng thi bảng", description: "Thi bảng đen: MC đọc xong, giáo viên bấm giờ" },
];
const getTeacherRoomWinner = (room) => room.roomMode === "BOARD" ? null : getGoldenBellWinner(room);
const SYNC_ERRORS = {
  "Teacher authentication is required": "Phiên đăng nhập giáo viên không hợp lệ. Vui lòng đăng nhập lại.",
  "Room not found": "Không tìm thấy phòng thi.",
  "Room expired": "Phòng thi đã hết hạn.",
  "Room has ended": "Phòng thi đã kết thúc.",
};

const TEACHER_STORAGE_KEYS = [
  "teacherAccessToken",
  "teacherName",
  "teacherUserId",
];

const clearTeacherStorage = () => {
  TEACHER_STORAGE_KEYS.forEach((key) => {
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
  });
};

const decodeJwtPayload = (token) => {
  try {
    const encodedPayload = token.split(".")[1];
    if (!encodedPayload) return null;

    const normalizedPayload = encodedPayload
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const paddedPayload = normalizedPayload.padEnd(
      Math.ceil(normalizedPayload.length / 4) * 4,
      "="
    );

    return JSON.parse(atob(paddedPayload));
  } catch {
    return null;
  }
};

const isValidTeacherToken = (token) => {
  const payload = decodeJwtPayload(token);
  if (!payload || payload.userType !== "TEACHER") return false;

  return !payload.exp || payload.exp * 1000 > Date.now();
};

const toArray = (value) => {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
};

const createEmptyRoom = (roomId = "", questionBankId = "", roomMode = "ONLINE") => ({
  roomId,
  code: roomId,
  questionBankId,
  roomMode,
  currentQuestion: null,
  questionNo: 0,
  usedQuestionIds: [],
  students: [],
});

const getInitialTeacher = () => {
  const token = sessionStorage.getItem("teacherAccessToken") || "";

  if (!isValidTeacherToken(token)) {
    clearTeacherStorage();
    return { token: "", name: "" };
  }

  return {
    token,
    name: sessionStorage.getItem("teacherName") || "",
  };
};

const TeacherGoldenBell = ({ preview }) => {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const questionBankId = preview?.room?.questionBankId || id || "";
  const roomId = preview?.room?.roomId || (searchParams.get("room") || "").trim().toUpperCase();

  const [teacher, setTeacher] = useState(() => preview ? { token: "", name: preview.teacherName } : getInitialTeacher());
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [room, setRoom] = useState(() =>
    preview?.room ?? createEmptyRoom(roomId, questionBankId)
  );
  const [questionBankInfo, setQuestionBankInfo] = useState(preview?.room ? {
    id: questionBankId,
    name: preview.room.questionBankName,
  } : {
    id: "",
    name: "",
  });
  const [questionBankOptions, setQuestionBankOptions] = useState([]);
  const [isQuestionBankMenuOpen, setIsQuestionBankMenuOpen] = useState(false);
  const [isLoadingQuestionBanks, setIsLoadingQuestionBanks] = useState(false);
  const [questionBankSearch, setQuestionBankSearch] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [socketStatus, setSocketStatus] = useState(preview?.room ? "connected" : "connecting");
  const [isRoomModeMenuOpen, setIsRoomModeMenuOpen] = useState(false);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [isEndingRoom, setIsEndingRoom] = useState(false);
  const [revivingStudentId, setRevivingStudentId] = useState(null);
  const [loadingDifficulty, setLoadingDifficulty] = useState(null);
  const [exhaustedQuestions, setExhaustedQuestions] = useState(null);
  const [isSyncingRoom, setIsSyncingRoom] = useState(false);
  const [clockOffset, setClockOffset] = useState(0);
  const [isSeatingOpen, setIsSeatingOpen] = useState(false);

  const socketRef = useRef(null);
  const creatingRoomRef = useRef(false);
  const endingRoomRef = useRef(false);
  const boardFinishedRef = useRef(false);
  const syncingRoomRef = useRef(false);
  const roomRef = useRef(room);
  const clockOffsetRef = useRef(0);
  const questionBankMenuRef = useRef(null);
  const roomModeMenuRef = useRef(null);
  const createRoomButtonRef = useRef(null);

  const isCreateRoomDisabled = isCreatingRoom || socketStatus !== "connected";
  const questionPoolKey = JSON.stringify([roomId, room.createdAt, questionBankId]);
  const isOutOfQuestions = exhaustedQuestions?.key === questionPoolKey ? exhaustedQuestions.difficulties : {};
  const isLoadingQuestion = Boolean(loadingDifficulty);
  const isBoardRoom = room.roomMode === "BOARD";
  const isAwaitingStart = isGoldenBellQuestionAwaitingStart(room);
  const now = useGoldenBellClock(!preview && Boolean(room.currentQuestion) && !room.questionEndedAt && !isAwaitingStart);
  const remainingSeconds = getGoldenBellRemainingSeconds(room, clockOffset, now);

  const students = useMemo(() => toArray(room.students), [room.students]);
  const activeStudents = students.filter((student) => student.status === "active");
  const passedStudents = students.filter(
    (student) =>
      student.status === "passed" && student.lastQuestionNo === room.questionNo && (student.resumeFromQuestionNo || 0) <= room.questionNo
  );
  const eliminatedStudents = students.filter(
    (student) => student.status === "eliminated"
  );
  const currentContent = useMemo(
    () => buildContentChain(room.currentQuestion),
    [room.currentQuestion]
  );
  const answers = useMemo(() => {
    return getQuestionAnswerOptions(room.currentQuestion);
  }, [room.currentQuestion]);

  const filteredStudents = useMemo(() => {
    const keyword = studentSearch.trim().toLocaleLowerCase("vi");
    if (!keyword) return students;

    return students.filter((student) =>
      [student.name, student.fullName, student.className, student.schoolName]
        .filter(Boolean)
        .some((value) => String(value).toLocaleLowerCase("vi").includes(keyword))
    );
  }, [students, studentSearch]);
  const isAnswerRevealed = isGoldenBellAnswerRevealed(room);
  const isAnswerPending = isGoldenBellAnswerPending(room);

  const isAuthenticated = Boolean(preview?.room || teacher.token);
  const winner = getTeacherRoomWinner(room);
  const isRoomFinished = room.status === "FINISHED" || room.status === "EXPIRED";
  const questionBankName =
    questionBankInfo.id === questionBankId
      ? questionBankInfo.name
      : "Đang tải tên đề thi...";
  const filteredQuestionBankOptions = useMemo(() => {
    const keyword = questionBankSearch.trim().toLocaleLowerCase("vi");
    if (!keyword) return questionBankOptions;

    return questionBankOptions.filter((option) =>
      [
        option.name,
        option.examSetName,
        option.gradeName,
        option.subjectName,
      ]
        .filter(Boolean)
        .some((value) => value.toLocaleLowerCase("vi").includes(keyword))
    );
  }, [questionBankOptions, questionBankSearch]);

  const acceptRoom = useCallback((nextRoom, { keepFinished = false } = {}) => {
    const previousRoom = roomRef.current;
    if (!nextRoom || (nextRoom.roomId || nextRoom.code) !== roomId ||
        !shouldApplyGoldenBellRoomState(previousRoom, nextRoom)) return false;

    if (nextRoom.serverNow !== previousRoom.serverNow) {
      clockOffsetRef.current = getGoldenBellClockOffset(nextRoom.serverNow, Date.now());
      setClockOffset(clockOffsetRef.current);
    }
    if (nextRoom.questionNo === 0 && previousRoom.questionNo > 0) setExhaustedQuestions(null);
    const normalizedRoom = {
      ...createEmptyRoom(roomId, questionBankId),
      ...withEliminationHistory(previousRoom.createdAt === nextRoom.createdAt ? previousRoom : null, nextRoom),
      usedQuestionIds: toArray(nextRoom.usedQuestionIds),
    };
    roomRef.current = normalizedRoom;
    setRoom(normalizedRoom);

    if (nextRoom.status === "EXPIRED") {
      toast.error("Phòng đã hết hạn sau 24 giờ.");
      navigate(`/teacher/${questionBankId}`, { replace: true });
    } else if (nextRoom.status === "FINISHED" && normalizedRoom.roomMode === "BOARD") {
      if (!boardFinishedRef.current) {
        boardFinishedRef.current = true;
        toast.success("Phòng thi đã kết thúc.");
        navigate(`/teacher/${questionBankId}`, { replace: true });
      }
    } else if (nextRoom.status === "FINISHED" && !keepFinished && !endingRoomRef.current) {
      navigate(`/teacher/${questionBankId}`, { replace: true });
    }
    return true;
  }, [navigate, questionBankId, roomId]);

  const syncRoom = (nextRoom) => {
    const socket = socketRef.current;
    if (syncingRoomRef.current) return Promise.resolve(false);
    if (!roomId || !socket?.connected) {
      toast.error("Cần kết nối phòng để cập nhật trạng thái.");
      return Promise.resolve(false);
    }

    syncingRoomRef.current = true;
    setIsSyncingRoom(true);
    return new Promise((resolve) => {
      socket.timeout(8000).emit("golden-bell:sync", { roomId, room: nextRoom }, (error, response) => {
        syncingRoomRef.current = false;
        setIsSyncingRoom(false);
        if (socketRef.current !== socket) {
          resolve(false);
          return;
        }

        if (!error && response?.room && (response.ok === true || response.message === "Stale room state")) {
          acceptRoom(response.room);
        } else {
          toast.error(error
            ? "Máy chủ chưa xác nhận cập nhật phòng. Vui lòng kiểm tra trạng thái và thử lại."
            : SYNC_ERRORS[response?.message] || "Không thể cập nhật trạng thái phòng.");
        }
        resolve(!error && response?.ok === true && Boolean(response.room));
      });
    });
  };

  useEffect(() => {
    if (!teacher.token || questionBankId) return undefined;

    let isCancelled = false;

    getCurrentGoldenBellQuestionBank(teacher.token)
      .then((questionBank) => {
        if (isCancelled) return;
        const roomQuery = roomId ? `?room=${encodeURIComponent(roomId)}` : "";
        navigate(`/teacher/${questionBank.id}${roomQuery}`, { replace: true });
      })
      .catch((error) => {
        if (isCancelled) return;
        toast.error(error.message || "Không thể tải đề Rung chuông vàng");
      });

    return () => {
      isCancelled = true;
    };
  }, [navigate, questionBankId, roomId, teacher.token]);

  useEffect(() => {
    if (!teacher.token || !questionBankId) return undefined;

    let isCancelled = false;

    getQuestionBankDetail(questionBankId, teacher.token)
      .then((response) => {
        if (isCancelled) return;
        const payload = response?.data?.data || response?.data || response;
        setQuestionBankInfo({
          id: questionBankId,
          name:
            payload?.title ||
            payload?.name ||
            payload?.code ||
            "Đề thi chưa có tên",
        });
      })
      .catch(() => {
        if (isCancelled) return;
        setQuestionBankInfo({
          id: questionBankId,
          name: "Không tải được tên đề thi",
        });
      });

    return () => {
      isCancelled = true;
    };
  }, [questionBankId, teacher.token]);

  useEffect(() => {
    if (!isQuestionBankMenuOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!questionBankMenuRef.current?.contains(event.target)) {
        setIsQuestionBankMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsQuestionBankMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isQuestionBankMenuOpen]);

  useEffect(() => {
    if (!isRoomModeMenuOpen) return undefined;

    const handleOutsideInteraction = (event) => {
      if (!roomModeMenuRef.current?.contains(event.target)) {
        setIsRoomModeMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsRoomModeMenuOpen(false);
        createRoomButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handleOutsideInteraction);
    document.addEventListener("focusin", handleOutsideInteraction);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideInteraction);
      document.removeEventListener("focusin", handleOutsideInteraction);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isRoomModeMenuOpen]);

  const loadQuestionBankOptions = useCallback(async () => {
    if (questionBankOptions.length || isLoadingQuestionBanks) return;

    setIsLoadingQuestionBanks(true);

    try {
      const options = await getQuestionBankOptions(teacher.token);
      const includesCurrentQuestionBank = options.some(
        (option) => option.id === questionBankId
      );

      setQuestionBankOptions(
        includesCurrentQuestionBank
          ? options
          : [
              {
                id: questionBankId,
                name: questionBankName,
                examSetName: "Đề thi hiện tại",
                gradeName: "",
                subjectName: "",
              },
              ...options,
            ]
      );
    } catch (error) {
      toast.error(error.message || "Không thể tải danh sách đề thi");
    } finally {
      setIsLoadingQuestionBanks(false);
    }
  }, [
    isLoadingQuestionBanks,
    questionBankId,
    questionBankName,
    questionBankOptions.length,
    teacher.token,
  ]);

  const handleToggleQuestionBankMenu = () => {
    setIsQuestionBankMenuOpen((isOpen) => {
      const nextIsOpen = !isOpen;
      if (nextIsOpen) void loadQuestionBankOptions();
      return nextIsOpen;
    });
  };

  const handleSelectQuestionBank = (option) => {
    if (option.id === questionBankId) {
      setIsQuestionBankMenuOpen(false);
      return;
    }

    if (roomId) {
      toast.error("Vui lòng kết thúc phòng hiện tại trước khi đổi đề thi");
      return;
    }

    setQuestionBankInfo({
      id: option.id,
      name: option.name,
    });
    setIsQuestionBankMenuOpen(false);
    setQuestionBankSearch("");
    navigate(`/teacher/${option.id}`);
  };

  useEffect(() => {
    if (!teacher.token || !questionBankId) return undefined;

    const socket = createAppSocket(teacher.token);
    socketRef.current = socket;

    const handleConnect = () => {
      setSocketStatus("connected");
      if (!roomId) return;

      socket.emit("golden-bell:join", {
        roomId,
      }, (response) => {
        if (socketRef.current !== socket) return;
        if (response?.ok === false) {
          toast.error("Phòng không tồn tại hoặc đã kết thúc");
          navigate(`/teacher/${questionBankId}`, { replace: true });
        } else if (response?.room) {
          handleRoomState(response.room);
        }
      });
    };

    const handleDisconnect = () => {
      setSocketStatus("disconnected");
      setIsCreatingRoom(false);
    };

    const handleConnectError = () => {
      setSocketStatus("disconnected");
      setIsCreatingRoom(false);
    };

    const handleRoomState = (nextRoom) => acceptRoom(nextRoom);

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("golden-bell:room-state", handleRoomState);

    return () => {
      if (roomId) socket.emit("golden-bell:leave", { roomId });
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("golden-bell:room-state", handleRoomState);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [acceptRoom, navigate, questionBankId, roomId, teacher.token]);

  const handleCreateRoom = (roomMode) => {
    if (creatingRoomRef.current) return;
    setIsRoomModeMenuOpen(false);

    if (!questionBankId) {
      toast.error("Đề Rung chuông vàng đang được tải, vui lòng thử lại");
      return;
    }

    if (!socketRef.current?.connected) {
      toast.error("Socket chưa kết nối, vui lòng thử lại");
      return;
    }

    creatingRoomRef.current = true;
    setIsCreatingRoom(true);
    socketRef.current.timeout(8000).emit(
      "golden-bell:create-room",
      { questionBankId, roomMode },
      (error, response) => {
        creatingRoomRef.current = false;
        setIsCreatingRoom(false);

        if (error) {
          toast.error(
            "Socket tạo phòng không phản hồi. Vui lòng kiểm tra cấu hình máy chủ."
          );
          return;
        }

        if (!response?.ok || !response.roomId) {
          toast.error(response?.message || "Không thể tạo phòng");
          return;
        }

        roomRef.current = response.room;
        setRoom(response.room);
        clockOffsetRef.current = getGoldenBellClockOffset(response.room.serverNow, Date.now());
        setClockOffset(clockOffsetRef.current);
        navigate(`/teacher/${questionBankId}?room=${response.roomId}`, {
          replace: true,
        });
        toast.success(`Đã tạo phòng ${response.roomId}`);
      }
    );
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setIsLoggingIn(true);

    try {
      const response = await loginTeacher({
        username: loginForm.username.trim(),
        password: loginForm.password,
        deviceId: "web-teacher",
      });
      const payload = response?.data?.data || response?.data || response;
      const accessToken = payload?.accessToken;

      if (!accessToken) {
        throw new Error("Không nhận được token giáo viên");
      }

      if (!isValidTeacherToken(accessToken)) {
        throw new Error("Tài khoản không có quyền giáo viên");
      }

      const name = payload?.fullName || payload?.userName || loginForm.username;
      sessionStorage.setItem("teacherAccessToken", accessToken);
      sessionStorage.setItem("teacherName", name);
      sessionStorage.setItem("teacherUserId", payload?.userId || "");
      setTeacher({ token: accessToken, name });
      toast.success("Đăng nhập giáo viên thành công");
    } catch (error) {
      toast.error(error.message || "Không thể đăng nhập giáo viên");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    clearTeacherStorage();
    setTeacher({ token: "", name: "" });
    roomRef.current = createEmptyRoom("", questionBankId);
    setRoom(roomRef.current);
  };

  const fetchQuestion = async (difficulty) => {
    if (isRoomFinished || getTeacherRoomWinner(roomRef.current) || isLoadingQuestion || syncingRoomRef.current || isOutOfQuestions[difficulty]) return;
    const socket = socketRef.current;
    if (!roomId || !socket?.connected) {
      toast.error("Vui lòng kết nối phòng trước khi phát câu hỏi.");
      return;
    }

    const currentRoom = roomRef.current;
    if ((currentRoom.roomId || currentRoom.code) !== roomId || !currentRoom.createdAt) return;
    const currentUsedIds = toArray(currentRoom.usedQuestionIds);
    const isSameQuestion = (latestRoom) => socketRef.current === socket &&
      latestRoom.createdAt === currentRoom.createdAt &&
      latestRoom.questionNo === currentRoom.questionNo &&
      latestRoom.currentQuestion?.id === currentRoom.currentQuestion?.id;
    setLoadingDifficulty(difficulty);

    try {
      const response = await getRandomQuestion(questionBankId, currentUsedIds, { difficulty });
      const nextQuestion = response?.data?.data || response?.data || response;
      if (!nextQuestion?.id) throw new Error("Không nhận được dữ liệu câu hỏi");
      if ((nextQuestion.difficulty ?? "EASY") !== difficulty || currentUsedIds.includes(nextQuestion.id)) {
        throw new Error("Máy chủ trả về câu hỏi không phù hợp.");
      }

      const latestRoom = roomRef.current;
      if (!isSameQuestion(latestRoom) || latestRoom.status === "FINISHED" || latestRoom.status === "EXPIRED" ||
          endingRoomRef.current || getTeacherRoomWinner(latestRoom)) return;
      await syncRoom({
        ...latestRoom,
        currentQuestion: nextQuestion,
        questionNo: (latestRoom.questionNo || 0) + 1,
        questionDurationSeconds: GOLDEN_BELL_QUESTION_SECONDS,
        questionAwaitingStart: latestRoom.roomMode === "BOARD",
        questionStartedAt: undefined,
        questionEndedAt: null,
        answerRevealed: false,
        answerRevealedAt: null,
        usedQuestionIds: [...currentUsedIds, nextQuestion.id],
      });
    } catch (error) {
      if (!isSameQuestion(roomRef.current)) return;
      if (error.status === 404) {
        setExhaustedQuestions((previous) => ({
          key: questionPoolKey,
          difficulties: {
            ...(previous?.key === questionPoolKey ? previous.difficulties : {}),
            [difficulty]: true,
          },
        }));
        toast(`Đã hết ${QUESTION_DIFFICULTIES[difficulty].toLowerCase()} trong ngân hàng`);
      } else {
        toast.error(error.message || "Không thể lấy câu hỏi");
      }
    } finally {
      setLoadingDifficulty(null);
    }
  };

  const handleResetRoom = async () => {
    if (isRoomFinished || isLoadingQuestion || isEndingRoom || getTeacherRoomWinner(roomRef.current)) return;
    const didSync = await syncRoom({
      ...createEmptyRoom(roomId, questionBankId, roomRef.current.roomMode),
      questionAwaitingStart: false,
      answerRevealed: false,
      answerRevealedAt: null,
    });
    if (didSync) {
      setExhaustedQuestions(null);
      toast.success("Đã reset phòng");
    }
  };

  const handleStartQuestion = () => {
    const currentRoom = roomRef.current;
    if (!roomId || !socketRef.current?.connected || syncingRoomRef.current || endingRoomRef.current ||
        isLoadingQuestion || !isGoldenBellQuestionAwaitingStart(currentRoom)) return;
    if ((currentRoom.roomId || currentRoom.code) !== roomId) return;
    void syncRoom({ ...currentRoom, questionAwaitingStart: false });
  };

  const handleRevealAnswer = async () => {
    const currentRoom = roomRef.current;
    if (!currentRoom?.currentQuestion || isGoldenBellAnswerRevealed(currentRoom) ||
        isGoldenBellQuestionAwaitingStart(currentRoom)) return;
    const didSync = await syncRoom(revealGoldenBellAnswer(currentRoom, new Date(getGoldenBellServerTime(clockOffset)).toISOString()));
    if (didSync) toast.success(isBoardRoom ? "Đã hiện đáp án trên sân thi đấu" : "Đã hiện đáp án cho học sinh và sân thi đấu");
  };

  const handleReviveStudent = async (studentId) => {
    if (revivingStudentId || isLoadingQuestion || isEndingRoom || isRoomFinished) return;
    if (!socketRef.current?.connected) {
      toast.error("Cần kết nối phòng để hồi sinh thí sinh.");
      return;
    }
    setRevivingStudentId(studentId);
    try {
      const socket = socketRef.current;
      const nextRoom = await reviveGoldenBellStudentOnServer(socket, roomRef.current, studentId);
      if (socketRef.current !== socket) return;
      acceptRoom(nextRoom);
      localStorage.setItem(podiumSelectionsKey(roomId, false), "{}");
      const student = nextRoom.students.find((item) => item.id === studentId);
      toast.success(`Đã hồi sinh ${student.name}. Thí sinh sẽ tiếp tục từ câu hỏi kế tiếp.`);
    } catch (error) {
      toast.error(error.message || "Không thể hồi sinh thí sinh.");
    } finally {
      setRevivingStudentId(null);
    }
  };

  const handleEndRoom = () => {
    const socket = socketRef.current;
    if (!roomId || !socket?.connected || endingRoomRef.current) return;

    const shouldEndRoom = window.confirm(
      isBoardRoom ? `Kết thúc phòng thi bảng ${roomId}?`
        : `Kết thúc phòng ${roomId}? Học sinh sẽ không thể tiếp tục tham gia hoặc trả lời.`
    );
    if (!shouldEndRoom) return;

    setIsEndingRoom(true);
    endingRoomRef.current = true;
    socket.timeout(8000).emit(
      "golden-bell:end-room",
      { roomId },
      (error, response) => {
        if (isBoardRoom && (boardFinishedRef.current || socketRef.current !== socket)) return;
        setIsEndingRoom(false);
        endingRoomRef.current = false;

        if (error || !response?.ok) {
          toast.error(response?.message || "Không thể kết thúc phòng");
          return;
        }

        if (!acceptRoom(response.room, { keepFinished: true }) && roomRef.current.status !== "FINISHED") return;
        if (isBoardRoom) return;
        const finalRoom = roomRef.current;
        toast.success("Sàn đấu đã kết thúc. Thầy/Cô có 1 phút để điều chỉnh thứ hạng.");
        openGoldenBellRanking(navigate, { ...finalRoom, questionBankName, teacherName: teacher.name }, `/teacher/${questionBankId}`, clockOffsetRef.current);
      }
    );
  };

  useGoldenBellWinnerCompletion({
    room, socketRef, connection: socketStatus, enabled: !isBoardRoom && Boolean(teacher.token) && !isEndingRoom,
    onStart: () => {
      endingRoomRef.current = true;
      setIsEndingRoom(true);
    },
    onFinished: (finalRoom) => {
      endingRoomRef.current = false;
      setIsEndingRoom(false);
      if (!acceptRoom(finalRoom, { keepFinished: true }) && roomRef.current.status !== "FINISHED") return;
      openGoldenBellRanking(navigate, { ...roomRef.current, questionBankName, teacherName: teacher.name }, `/teacher/${questionBankId}`, clockOffsetRef.current);
    },
    onError: (failure) => {
      endingRoomRef.current = false;
      setIsEndingRoom(false);
      toast.error(failure.message);
    },
  });

  const handleCopyStudentLink = async () => {
    if (!roomId) return;
    await navigator.clipboard.writeText(`${window.location.origin}/golden-bell/${roomId}`);
    toast.success("Đã copy link học sinh");
  };

  const handleOpenArena = () => {
    if (!roomId) return;
    window.open(`/golden-bell-arena/${roomId}`, "_blank", "noopener,noreferrer");
  };
  const renderContent = (chain, emptyMessage = "Chưa có nội dung.") => {
    if (!chain.length) {
      return <p className="text-gray-500">{emptyMessage}</p>;
    }

    return chain.map((item) => {
      if (item.contentType === "TEXT") {
        return (
          <p key={item.id} className="text-base font-medium text-gray-900 leading-7">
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
            className="my-3 max-w-full rounded-lg border border-gray-200"
          />
        );
      }

      if (item.contentType === "AUDIO") {
        return <audio key={item.id} controls src={buildAssetUrl(item.content)} className="w-full" />;
      }

      return null;
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 text-yellow-700">
              <Bell size={24} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Giáo viên đăng nhập</h1>
            <p className="mt-1 text-sm text-gray-500">Điều khiển phòng Rung chuông vàng</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Tài khoản giáo viên
              </label>
              <input
                value={loginForm.username}
                onChange={(event) =>
                  setLoginForm((prev) => ({ ...prev, username: event.target.value }))
                }
                required
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                placeholder="Nhập tài khoản"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Mật khẩu
              </label>
              <input
                type="password"
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((prev) => ({ ...prev, password: event.target.value }))
                }
                required
                className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                placeholder="Nhập mật khẩu"
              />
            </div>
            <button
              type="submit"
              disabled={isLoggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-yellow-600 px-4 py-2 font-semibold text-white hover:bg-yellow-700 disabled:opacity-60"
            >
              {isLoggingIn && <Loader2 className="animate-spin" size={16} />}
              {isLoggingIn ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>
          </form>
          <div className="mt-4 flex justify-center">
            <GuideLink section="giao-vien">Hướng dẫn</GuideLink>
          </div>
        </div>
      </div>
    );
  }

  if (!questionBankId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-100 px-4">
        <div className="flex items-center gap-3 text-gray-600">
          <Loader2 className="animate-spin" size={22} />
          Đang tải đề Rung chuông vàng...
        </div>
        <GuideLink section="giao-vien">Hướng dẫn</GuideLink>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {!preview && !isBoardRoom && <TeacherGoldenBellCelebration room={room} roomId={roomId} />}
      {isRoomFinished && <p role="status" className="bg-green-100 px-4 py-3 text-center font-bold text-green-800">Phòng {roomId} đã kết thúc. Thầy/Cô có thể tạo phòng khác để bắt đầu cuộc thi mới.</p>}
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-yellow-700 font-semibold">
              <Bell size={18} />
              <span>Rung chuông vàng</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  socketStatus === "connected"
                    ? "bg-green-100 text-green-700"
                    : socketStatus === "connecting"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-gray-200 text-gray-600"
                }`}
              >
                {socketStatus === "connected"
                  ? "Socket online"
                  : socketStatus === "connecting"
                    ? "Đang kết nối"
                    : "Mất kết nối"}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">
              Xin chào Thầy/Cô {teacher.name}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Cảm ơn Thầy/Cô đã đồng hành cùng cuộc thi Rung chuông vàng!
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap md:justify-end">
            <div ref={questionBankMenuRef} className="relative min-w-72 max-w-full">
              <button
                type="button"
                onClick={handleToggleQuestionBankMenu}
                aria-expanded={isQuestionBankMenuOpen}
                aria-haspopup="listbox"
                className={`flex w-full items-center justify-between gap-3 rounded-lg border bg-white px-4 py-2 text-left transition hover:bg-yellow-50 focus:outline-none focus:ring-2 focus:ring-yellow-400 ${
                  isQuestionBankMenuOpen
                    ? "border-yellow-500 ring-2 ring-yellow-100"
                    : "border-yellow-300"
                }`}
                title={`Question bank: ${questionBankId}`}
              >
                <span className="min-w-0">
                  <span className="block text-xs font-medium text-gray-500">Đề thi</span>
                  <span className="block max-w-72 truncate font-semibold text-gray-900">
                    {questionBankName}
                  </span>
                </span>
                <ChevronDown
                  size={18}
                  className={`shrink-0 text-yellow-700 transition-transform ${
                    isQuestionBankMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isQuestionBankMenuOpen && (
                <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl sm:right-auto sm:w-[420px]">
                  <div className="border-b border-gray-100 p-3">
                    <p className="mb-2 text-sm font-semibold text-gray-900">
                      Chọn đề thi
                    </p>
                    <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 focus-within:border-yellow-400 focus-within:ring-2 focus-within:ring-yellow-100">
                      <Search size={16} className="shrink-0 text-gray-400" />
                      <input
                        autoFocus
                        value={questionBankSearch}
                        onChange={(event) => setQuestionBankSearch(event.target.value)}
                        placeholder="Tìm theo tên đề, môn hoặc khối..."
                        className="w-full bg-transparent py-2 text-sm outline-none"
                      />
                    </div>
                  </div>

                  <div className="max-h-80 overflow-y-auto p-2" role="listbox">
                    {isLoadingQuestionBanks ? (
                      <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
                        <Loader2 className="animate-spin" size={18} />
                        Đang tải danh sách đề thi...
                      </div>
                    ) : filteredQuestionBankOptions.length === 0 ? (
                      <p className="py-8 text-center text-sm text-gray-500">
                        {questionBankOptions.length
                          ? "Không tìm thấy đề thi phù hợp"
                          : "Chưa có đề thi để lựa chọn"}
                      </p>
                    ) : (
                      filteredQuestionBankOptions.map((option) => {
                        const isSelected = option.id === questionBankId;

                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handleSelectQuestionBank(option)}
                            className={`mb-1 flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition last:mb-0 ${
                              isSelected
                                ? "bg-yellow-50 text-yellow-900"
                                : "text-gray-900 hover:bg-gray-50"
                            }`}
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold">
                                {option.name}
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-gray-500">
                                {[option.gradeName, option.subjectName, option.examSetName]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                            </span>
                            {isSelected && (
                              <Check size={17} className="mt-0.5 shrink-0 text-yellow-700" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>

                  {roomId && (
                    <p className="border-t border-yellow-100 bg-yellow-50 px-3 py-2 text-xs text-yellow-800">
                      Kết thúc phòng hiện tại trước khi đổi đề thi.
                    </p>
                  )}
                </div>
              )}
            </div>
            <div ref={roomModeMenuRef} className="relative sm:w-60">
              <button
                ref={createRoomButtonRef}
                type="button"
                onClick={() => setIsRoomModeMenuOpen((isOpen) => !isOpen)}
                disabled={isCreateRoomDisabled}
                aria-expanded={isRoomModeMenuOpen}
                className="inline-flex h-full w-full items-center justify-center gap-2 rounded-lg bg-yellow-600 px-4 py-2 font-semibold text-white hover:bg-yellow-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-600 disabled:opacity-60"
              >
                {isCreatingRoom ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <PlusCircle size={16} />
                )}
                {roomId ? "Tạo phòng khác" : "Tạo phòng mới"}
                <ChevronDown size={16} className={isRoomModeMenuOpen ? "rotate-180" : ""} />
              </button>
              {isRoomModeMenuOpen && (
                <div className="absolute inset-x-0 z-50 mt-2 max-h-64 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-xl">
                  {ROOM_MODES.map(({ value, label, description }, index) => (
                    <button
                      key={value}
                      type="button"
                      autoFocus={index === 0}
                      disabled={isCreateRoomDisabled}
                      onClick={() => handleCreateRoom(value)}
                      className="block w-full rounded-lg px-3 py-2.5 text-left text-gray-900 hover:bg-yellow-50 focus-visible:bg-yellow-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-yellow-500 disabled:opacity-60"
                    >
                      <span className="block text-sm font-semibold">{label}</span>
                      <span className="mt-0.5 block text-xs text-gray-600">{description}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <GuideLink section="giao-vien">Hướng dẫn</GuideLink>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 py-2 font-semibold text-gray-700 hover:bg-white"
            >
              <LogOut size={16} />
              Đăng xuất
            </button>
          </div>
        </div>

        {!roomId && (
          <div className="mb-4 rounded-xl border border-yellow-200 bg-yellow-50 p-6 text-center">
            <Bell className="mx-auto mb-3 text-yellow-600" size={36} />
            <h2 className="text-xl font-bold text-gray-900">Chưa mở phòng thi đấu</h2>
            <p className="mt-1 text-sm text-gray-600">
              Bấm “Tạo phòng mới” và chọn loại phòng để bắt đầu.
            </p>
          </div>
        )}

        {roomId && <>
        <div className={`mb-4 grid gap-3 ${isBoardRoom ? "md:grid-cols-[minmax(0,1fr)_360px]" : "md:grid-cols-4"}`}>
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <p className="text-sm text-gray-500">Mã phòng</p>
            <p className="mt-1 text-2xl font-bold tracking-wider text-gray-900">
              {room.code || "------"}
            </p>
            <p className="mt-1 text-sm font-medium text-gray-700">
              {isBoardRoom ? "Phòng thi bảng" : "Phòng thi online"}
            </p>
          </div>
          {!isBoardRoom && <>
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">Đã join</p>
              <p className="mt-1 text-2xl font-bold text-gray-900">{students.length}</p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">Qua câu hiện tại</p>
              <p className="mt-1 text-2xl font-bold text-green-700">{passedStudents.length}</p>
            </div>
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <p className="text-sm text-gray-500">Bị loại</p>
              <p className="mt-1 text-2xl font-bold text-red-600">{eliminatedStudents.length}</p>
            </div>
          </>}
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <section className="rounded-lg border border-gray-200 bg-white">
            <div className="border-b border-gray-200 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-sm text-gray-500">Câu hiện tại: {room.questionNo || 0}</p>
                  <h2 className="text-lg font-bold text-gray-900">Nội dung câu hỏi</h2>
                  {room.currentQuestion && (
                    <p className="mt-1 flex items-center gap-2 text-sm">
                      <span className="rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                        {QUESTION_DIFFICULTIES[room.currentQuestion.difficulty ?? "EASY"]}
                      </span>
                      <span className="tabular-nums text-slate-600">
                        {isAwaitingStart
                          ? isBoardRoom ? <span className="whitespace-nowrap">Chờ bấm giờ</span> : "Chờ bắt đầu tính giờ"
                          : `Còn ${remainingSeconds} giây`}
                      </span>
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {!isBoardRoom && <button type="button" disabled={!roomId} onClick={() => openGoldenBellRanking(navigate, { ...room, questionBankName, teacherName: teacher.name }, `/teacher/${questionBankId}?room=${roomId}`, clockOffset)} className="inline-flex items-center gap-2 rounded-lg border border-green-300 px-3 py-2 text-sm font-semibold text-green-700 hover:bg-green-50 disabled:opacity-60"><Trophy size={16} />Xếp hạng</button>}
                  <GuideLink section="giao-vien">Hướng dẫn</GuideLink>
                  {!isBoardRoom && <button
                    type="button"
                    onClick={handleCopyStudentLink}
                    disabled={!roomId}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    <Copy size={16} />
                    Copy link học sinh
                  </button>}
                  <button
                    type="button"
                    onClick={handleOpenArena}
                    disabled={!roomId}
                    className="inline-flex items-center gap-2 rounded-lg border border-blue-300 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    <ExternalLink size={16} />
                    Mở sân thi đấu
                  </button>
                  {!isBoardRoom && <button type="button" onClick={() => setIsSeatingOpen(true)} disabled={!roomId} className="inline-flex items-center gap-2 rounded-lg border border-violet-300 px-3 py-2 text-sm font-semibold text-violet-700 hover:bg-violet-50 disabled:opacity-60">
                    <LayoutGrid size={16} />
                    Sơ đồ chỗ ngồi
                  </button>}
                  <button
                    type="button"
                    onClick={handleResetRoom}
                    disabled={!roomId || isRoomFinished || isLoadingQuestion || isSyncingRoom || isEndingRoom || Boolean(revivingStudentId) || Boolean(winner)}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    <RotateCcw size={16} />
                    Reset phòng
                  </button>
                  <button
                    type="button"
                    onClick={handleEndRoom}
                    disabled={!roomId || isEndingRoom || isRoomFinished || Boolean(revivingStudentId)}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    {isEndingRoom ? (
                      <Loader2 className="animate-spin" size={16} />
                    ) : (
                      <XCircle size={16} />
                    )}
                    Kết thúc phòng
                  </button>
                  {(isBoardRoom || isAwaitingStart) && (
                    <button
                      type="button"
                      onClick={handleStartQuestion}
                      disabled={!roomId || !isAwaitingStart || isRoomFinished || isSyncingRoom || isLoadingQuestion || isEndingRoom || socketStatus !== "connected"}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60"
                    >
                      <Play size={16} />
                      {isBoardRoom ? "Bấm giờ" : "Bắt đầu tính giờ"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleRevealAnswer}
                    disabled={!roomId || !isAnswerPending || isAwaitingStart || isRoomFinished || isSyncingRoom || isLoadingQuestion || socketStatus !== "connected"}
                    className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60"
                  >
                    <Eye size={16} />
                    {isAnswerRevealed ? "Đã hiện đáp án" : "Hiện đáp án"}
                  </button>
                  {Object.entries(QUESTION_DIFFICULTIES).map(([difficulty, label]) => (
                    <button
                      key={difficulty}
                      type="button"
                      disabled={!roomId || socketStatus !== "connected" || isLoadingQuestion || isSyncingRoom || isRoomFinished || isEndingRoom ||
                        Boolean(revivingStudentId) || Boolean(winner) || isOutOfQuestions[difficulty]}
                      onClick={() => fetchQuestion(difficulty)}
                      aria-busy={loadingDifficulty === difficulty}
                      className="inline-flex items-center gap-2 rounded-lg bg-yellow-600 px-4 py-2 text-sm font-semibold text-white hover:bg-yellow-700 disabled:opacity-60"
                    >
                      {loadingDifficulty === difficulty ? <Loader2 className="animate-spin" size={16} /> : <Play size={16} />}
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {isAnswerPending && !isAwaitingStart && (
                <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
                  {isBoardRoom
                    ? "Bấm “Hiện đáp án” để công bố đáp án đúng trên sân thi đấu."
                    : "Học sinh và sân thi đấu chưa thấy đáp án đúng. Bấm “Hiện đáp án” để công bố (học sinh sẽ không thể đổi đáp án nữa)."}
                </div>
              )}

              {Object.keys(isOutOfQuestions).length > 0 && (
                <div className="mt-3 rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
                  {Object.keys(isOutOfQuestions).map((difficulty) => (
                    <p key={difficulty}>Đã hết {QUESTION_DIFFICULTIES[difficulty].toLowerCase()} trong ngân hàng.</p>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5">
              <div className="mb-5 space-y-4">{renderContent(currentContent, "Giáo viên chưa phát câu hỏi.")}</div>
              <div className="grid gap-3">
                {answers.map((answer, index) => (
                  <div
                    key={answer.id}
                    className={`rounded-lg border p-3 ${
                      answer.isCorrect
                        ? "border-green-300 bg-green-50"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <div className="mb-1 flex items-center gap-2 font-semibold text-gray-900">
                      <span>{String.fromCharCode(65 + index)}.</span>
                      {answer.isCorrect && (
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                          Đáp án đúng
                        </span>
                      )}
                    </div>
                    <div>{renderContent(buildContentChain(answer), "Đáp án chưa có nội dung.")}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {isBoardRoom ? <GoldenBellNumberSeating key={roomId} roomId={roomId} /> : <aside className="space-y-4">
            <div className="rounded-lg border border-gray-200 bg-white p-4">
              <div className="mb-4 flex items-center gap-2">
                <Trophy size={18} className="text-yellow-700" />
                <h2 className="font-semibold text-gray-900">Tổng quan</h2>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                  <span className="text-sm text-gray-600">Đang thi</span>
                  <span className="font-bold">{activeStudents.length}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-green-50 px-3 py-2">
                  <span className="text-sm text-gray-600">Qua câu</span>
                  <span className="font-bold text-green-700">{passedStudents.length}</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-red-50 px-3 py-2">
                  <span className="text-sm text-gray-600">Bị loại</span>
                  <span className="font-bold text-red-600">{eliminatedStudents.length}</span>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white">
              <div className="space-y-3 border-b border-gray-200 p-4">
                <div className="flex items-center gap-2">
                  <Users size={18} className="text-yellow-700" />
                  <h2 className="font-semibold text-gray-900">Học sinh</h2>
                </div>
                <label className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-100">
                  <Search size={16} className="shrink-0 text-gray-400" aria-hidden="true" />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(event) => setStudentSearch(event.target.value)}
                    placeholder="Tìm theo tên học sinh..."
                    aria-label="Tìm học sinh theo tên"
                    className="w-full min-w-0 bg-transparent text-sm text-gray-900 outline-none"
                  />
                </label>
              </div>
              <div className="max-h-[520px] overflow-y-auto p-3">
                {students.length === 0 ? (
                  <p className="py-8 text-center text-sm text-gray-500">
                    Chưa có học sinh join.
                  </p>
                ) : filteredStudents.length === 0 ? (
                  <p className="py-8 text-center text-sm text-gray-500">
                    Không tìm thấy học sinh phù hợp.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {filteredStudents.map((student) => (
                      <div
                        key={student.id}
                        className={`rounded-lg border p-3 ${winner?.id === student.id ? "border-yellow-400 bg-gradient-to-b from-yellow-50 to-amber-100" : "border-gray-200"}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <StudentAvatar student={student} token={teacher.token} />
                            <div>
                            <p className="font-semibold text-gray-900">{student.name}</p>
                            {(student.className || student.schoolName) && <p className="text-xs text-gray-500">{[student.className, student.schoolName].filter(Boolean).join(" · ")}</p>}
                            <p className="text-xs text-gray-500">
                              Câu cuối: {student.lastQuestionNo || 0}
                            </p>
                            </div>
                          </div>
                          {winner?.id === student.id ? <GoldenBellWinnerBadge /> : <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${
                              isWaitingAfterGoldenBellRevival(student, room.questionNo)
                                ? "bg-blue-100 text-blue-700"
                                : student.status === "passed"
                                ? "bg-green-100 text-green-700"
                                : student.status === "eliminated"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {student.status === "passed" ? (
                              <CheckCircle2 size={14} />
                            ) : student.status === "eliminated" ? (
                              <XCircle size={14} />
                            ) : (
                              <Users size={14} />
                            )}
                            {isWaitingAfterGoldenBellRevival(student, room.questionNo) ? "Đã hồi sinh · Chờ câu tiếp theo" : student.status === "passed"
                              ? "Qua"
                              : student.status === "eliminated"
                                ? "Bị loại"
                                : "Đang thi"}
                          </span>}
                        </div>
                        <div className="mt-2 grid grid-cols-[1fr_1fr_auto] items-center gap-2 text-sm">
                          <div className="rounded bg-green-50 px-2 py-1 text-green-700">
                            Đúng: {student.correctCount || 0}
                          </div>
                          <div className="rounded bg-red-50 px-2 py-1 text-red-600">
                            Sai: {student.wrongCount || 0}
                          </div>
                          {student.status === "eliminated" && <button type="button" aria-label={`Hồi sinh ${student.name}`} onClick={() => handleReviveStudent(student.id)} aria-busy={revivingStudentId === student.id} disabled={isRoomFinished || isLoadingQuestion || isEndingRoom || socketStatus !== "connected" || Boolean(revivingStudentId)} className="inline-flex items-center justify-center gap-1 rounded border border-green-300 bg-green-50 px-2 py-1 text-xs font-semibold text-green-700 hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-40"><RotateCcw size={13} aria-hidden="true" />{revivingStudentId === student.id ? "Đang hồi sinh..." : "Hồi sinh"}</button>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </aside>}
        </div>
        </>}
        {!isBoardRoom && isSeatingOpen && <GoldenBellSeatingEditor roomId={roomId} students={students} token={teacher.token} onClose={() => setIsSeatingOpen(false)} />}
      </div>
    </div>
  );
};

export default function TeacherGoldenBellPage({ preview }) {
  const { id } = useParams();
  const [params] = useSearchParams();
  // A different room (including no room) starts with a fresh control panel.
  return <TeacherGoldenBell preview={preview} key={`${id || ""}:${params.get("room") || ""}`} />;
}
