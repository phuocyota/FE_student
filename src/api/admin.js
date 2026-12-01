import { apiRequest } from "./client";
import { API } from "./endpoint";
import { normalizeAdminPagination } from "../utils/adminPagination";
import { ADMIN_TOKEN_KEY } from "../utils/adminSession";

const request = async (path, options) => {
  try {
    const response = await apiRequest(path, options);
    if (response?.success === false) {
      throw new Error(response.message || "Yêu cầu không thành công.");
    }
    return response;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Không thể kết nối với máy chủ.");
    }
    if (error instanceof SyntaxError || error.message === "Request failed") {
      throw new Error("Máy chủ không trả về phản hồi hợp lệ.");
    }
    throw error;
  }
};

export const loginAdmin = async ({ username, password, deviceId }) => {
  const response = await request(API.AUTH.LOGIN_ADMIN, {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({ username, password, deviceId }),
  });
  return response?.data;
};

const adminRequest = (path, options) => request(path, {
  ...options,
  token: localStorage.getItem(ADMIN_TOKEN_KEY),
});

const createResourceApi = (path) => ({
  async list({ page = 1, size = 10, search = "", zoneId = "", signal } = {}) {
    const query = new URLSearchParams({ page, size });
    if (search) query.set("search", search);
    if (zoneId) query.set("zoneId", zoneId);
    const response = await adminRequest(`${path}?${query}`, { signal });
    return normalizeAdminPagination(response);
  },
  create: (values) => adminRequest(path, { method: "POST", body: JSON.stringify(values) }),
  update: (id, values) => adminRequest(`${path}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(values),
  }),
  remove: (id) => adminRequest(`${path}/${encodeURIComponent(id)}`, { method: "DELETE" }),
});

export const adminZones = createResourceApi(API.ADMIN.ZONE);
export const adminSchools = createResourceApi(API.ADMIN.SCHOOL);

export const listAdminZoneOptions = async (signal) => {
  const zones = [];
  let page = 1;
  let result;
  do {
    result = await adminZones.list({ page, size: 100, signal });
    zones.push(...result.rows);
    page += 1;
  } while (page <= result.pageCount);

  return zones.sort((first, second) => first.name.localeCompare(second.name, "vi"));
};
