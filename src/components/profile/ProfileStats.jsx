import React, { useEffect, useState } from "react";
import { getMyStatistics } from "../../api/attempt"; // chỉnh path cho đúng

import { formatScore } from "../../utils/formatScore";

const ProfileStats = ({ previewStats }) => {
  const [stats, setStats] = useState(previewStats ?? null);
  const [loading, setLoading] = useState(!previewStats);

  useEffect(() => {
    if (previewStats) return;
    const fetchStats = async () => {
      try {
const res = await getMyStatistics();
// console.log("🔥 API raw:", res);
setStats(res.data || res);
      } catch (err) {
        console.error("Fetch statistics error:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [previewStats]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-6">
        <p className="text-gray-500">Đang tải thống kê...</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6">
      <h3 className="text-lg font-bold mb-6 text-gray-700">
        Thành tích học tập
      </h3>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <StatBox
          title="Số đề đã làm"
          value={stats?.totalAttempts || 0}
        />

        <StatBox
          title="Điểm trung bình"
          value={formatScore(stats?.averageScore, { fixedDecimals: true })}
        />

        <StatBox
          title="Điểm cao nhất"
          value={formatScore(stats?.highestScore)}
        />

        <StatBox
          title="Xếp hạng"
          value={`Top ${stats?.percentileRank || 0}%`}
        />
      </div>
    </div>
  );
};

const StatBox = ({ title, value }) => (
  <div className="bg-gray-50 rounded-xl p-4 text-center">
    <p className="text-sm text-gray-500">{title}</p>
    <p className="text-xl font-bold text-green-600 mt-2">
      {value}
    </p>
  </div>
);

export default ProfileStats;
