import React from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import RankingRoom from "../components/GoldenBellRanking/RankingRoom";
import RankingRoomForm from "../components/GoldenBellRanking/RankingRoomForm";
import { hasTeacherRankingSession } from "../utils/goldenBellRanking";

export default function GoldenBellRanking({ preview = false, previewRoom }) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const requestedRoom = params.get("room") || "";
  const isPreview = preview || Boolean(previewRoom);
  const roomId = isPreview ? previewRoom?.roomId : /^\d{6}$/.test(requestedRoom) ? requestedRoom : "";
  const canManage = !isPreview && hasTeacherRankingSession();
  const suppliedReturn = location.state?.returnTo;
  const returnTo = typeof suppliedReturn === "string" && /^\/(golden-bell(?:-arena)?|teacher)(\/|\?|$)/.test(suppliedReturn)
    ? suppliedReturn
    : `/golden-bell/${roomId}`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 via-gray-50 to-white">
      {roomId ? (
        <RankingRoom
          key={roomId}
          roomId={roomId}
          canManage={canManage}
          snapshot={location.state?.room}
          initialClockOffset={location.state?.room?.roomId === roomId ? location.state.clockOffset : undefined}
          previewRoom={previewRoom}
          returnTo={returnTo}
        />
      ) : (
        <RankingRoomForm onSelectRoom={setParams} />
      )}
    </div>
  );
}
