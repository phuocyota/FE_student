import assert from "node:assert/strict";
import test from "node:test";
import { normalizeAdminPagination } from "../src/utils/adminPagination.js";
import {
  isAdminUserType,
  isUsableAdminSession,
  parseAdminUser,
} from "../src/utils/adminSession.js";

test("chỉ chấp nhận hai loại tài khoản quản trị", () => {
  assert.equal(isAdminUserType("ADMIN"), true);
  assert.equal(isAdminUserType("ADMIN_LONG_AN"), true);
  for (const role of ["STUDENT", "TEACHER", "admin", "", undefined]) {
    assert.equal(isAdminUserType(role), false);
  }
});

test("phiên quản trị yêu cầu token còn hạn và thông tin quyền hợp lệ", () => {
  const token = `header.${btoa(JSON.stringify({ exp: 1000 }))}.signature`;
  const admin = parseAdminUser('{"userType":"ADMIN_LONG_AN"}');
  assert.equal(isUsableAdminSession(token, admin, 999_999), true);
  assert.equal(isUsableAdminSession(token, admin, 1_000_000), false);
  assert.equal(isUsableAdminSession(token, { userType: "STUDENT" }, 999_999), false);
  assert.equal(isUsableAdminSession("invalid", admin, 999_999), false);
  assert.equal(isUsableAdminSession(token, parseAdminUser("{"), 999_999), false);
  assert.equal(parseAdminUser(null), null);
});

test("chuẩn hóa danh sách và tổng số theo cấu trúc phân trang NestJS", () => {
  const rows = [{ id: "zone-1", code: "HCM", name: "Hồ Chí Minh" }];
  const response = { success: true, data: { data: rows, total: 21, page: 3, size: 10 } };
  assert.deepEqual(normalizeAdminPagination(response), {
    rows, total: 21, page: 3, size: 10, pageCount: 3,
  });
  assert.deepEqual(normalizeAdminPagination({ data: { data: [], total: 0, page: 1, size: 10 } }), {
    rows: [], total: 0, page: 1, size: 10, pageCount: 1,
  });
  assert.deepEqual(normalizeAdminPagination({ data: { data: rows, total: 21, page: "3", size: "10" } }), {
    rows, total: 21, page: 3, size: 10, pageCount: 3,
  });
});

test("phân biệt dữ liệu phân trang sai contract với danh sách trống", () => {
  assert.throws(() => normalizeAdminPagination({ data: [] }), /không hợp lệ/);
  assert.throws(
    () => normalizeAdminPagination({ data: { data: [], total: 0, page: 1, size: 0 } }),
    /không hợp lệ/,
  );
});
