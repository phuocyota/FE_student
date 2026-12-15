export const DEFAULT_NUMBER_SEATING_COUNT = 20;
export const MAX_NUMBER_SEATING_COUNT = 200;

export const numberSeatingKey = (roomId) => `goldenBellNumberSeating:${roomId}`;

const clampInteger = (value, max, fallback) => {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(1, Math.trunc(number))) : fallback;
};

export const normalizeNumberSeatingCount = (value, fallback = DEFAULT_NUMBER_SEATING_COUNT) =>
  clampInteger(value, MAX_NUMBER_SEATING_COUNT, fallback);

export const orderNumberSeats = (count, order) => {
  const remaining = new Set(Array.from({ length: count }, (_, index) => index + 1));
  const kept = Array.isArray(order) ? order.filter((number) => remaining.delete(number)) : [];
  return [...kept, ...remaining];
};

export const normalizeNumberSeating = (value) => {
  const count = normalizeNumberSeatingCount(value?.count);
  return {
    count,
    columns: clampInteger(value?.columns, 8, 5),
    order: orderNumberSeats(count, value?.order),
  };
};

export const swapNumberSeats = (order, first, second) => {
  const from = order.indexOf(first);
  const to = order.indexOf(second);
  if (from < 0 || to < 0 || from === to) return order;
  const next = [...order];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
};
