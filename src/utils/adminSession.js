import { isUsableAccessToken } from "./accessToken.js";

export const ADMIN_TOKEN_KEY = "adminAccessToken";
export const ADMIN_USER_KEY = "adminUser";

export const isAdminUserType = (userType) =>
  userType === "ADMIN" || userType === "ADMIN_LONG_AN";

export const isUsableAdminSession = (token, user, now) =>
  isAdminUserType(user?.userType) && isUsableAccessToken(token, now);

export const parseAdminUser = (value) => {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};
