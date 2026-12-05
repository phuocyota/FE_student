const scoreFormat = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 2,
});

const averageScoreFormat = new Intl.NumberFormat("vi-VN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatScore(value, { fixedDecimals = false } = {}) {
  const score = typeof value === "number" || typeof value === "string"
    ? Number(value)
    : NaN;
  if (!Number.isFinite(score)) return "0";

  const formatter = fixedDecimals ? averageScoreFormat : scoreFormat;
  return formatter.format(score);
}
