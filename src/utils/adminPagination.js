const paginationNumber = (value) =>
  typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;

export const normalizeAdminPagination = (response) => {
  const pagination = response?.data;
  const rows = pagination?.data;
  const total = paginationNumber(pagination?.total);
  const page = paginationNumber(pagination?.page);
  const size = paginationNumber(pagination?.size);

  if (
    !Array.isArray(rows) ||
    !Number.isSafeInteger(total) || total < 0 ||
    !Number.isSafeInteger(page) || page < 1 ||
    !Number.isSafeInteger(size) || size < 1
  ) {
    throw new Error("Dữ liệu phân trang từ máy chủ không hợp lệ.");
  }

  return { rows, total, page, size, pageCount: Math.max(1, Math.ceil(total / size)) };
};
