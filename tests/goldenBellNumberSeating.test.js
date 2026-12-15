import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeNumberSeating,
  normalizeNumberSeatingCount,
  numberSeatingKey,
  orderNumberSeats,
  swapNumberSeats,
} from "../src/utils/goldenBellNumberSeating.js";
import { seatingKey } from "../src/utils/goldenBellSeating.js";

test("sơ đồ mặc định có 20 số theo thứ tự, 5 cột và key riêng cho từng phòng", () => {
  assert.deepEqual(normalizeNumberSeating(null), {
    count: 20,
    columns: 5,
    order: Array.from({ length: 20 }, (_, index) => index + 1),
  });
  assert.notEqual(numberSeatingKey("A"), numberSeatingKey("B"));
  assert.notEqual(numberSeatingKey("A"), seatingKey("A"));
});

test("giới hạn số lượng và giữ giá trị đã chốt khi ô nhập trống hoặc không hợp lệ", () => {
  assert.equal(normalizeNumberSeatingCount("", 17), 17);
  assert.equal(normalizeNumberSeatingCount("  ", 17), 17);
  assert.equal(normalizeNumberSeatingCount("abc", 17), 17);
  assert.equal(normalizeNumberSeatingCount("0"), 1);
  assert.equal(normalizeNumberSeatingCount("201"), 200);
  assert.equal(normalizeNumberSeatingCount("10.7"), 10);
});

test("khôi phục dữ liệu hợp lệ và bỏ số trùng, số ngoài phạm vi hoặc sai kiểu", () => {
  const saved = { count: 4, columns: 8, order: [3, 1, 4, 2] };
  assert.deepEqual(normalizeNumberSeating(JSON.parse(JSON.stringify(saved))), saved);
  assert.deepEqual(normalizeNumberSeating({
    count: 4, columns: 9, order: [4, 4, "2", null, 0, 7, 1],
  }), { count: 4, columns: 8, order: [4, 1, 2, 3] });
  assert.deepEqual(normalizeNumberSeating({
    count: 2, columns: {}, order: "2,1",
  }), { count: 2, columns: 5, order: [1, 2] });
});

test("tăng số lượng thêm số mới vào cuối, giảm số lượng giữ thứ tự của các số còn lại", () => {
  const order = [4, 2, 3, 1];
  assert.deepEqual(orderNumberSeats(6, order), [4, 2, 3, 1, 5, 6]);
  assert.deepEqual(orderNumberSeats(3, order), [2, 3, 1]);
  assert.deepEqual(orderNumberSeats(3), [1, 2, 3]);
});

test("đổi chỗ hai số và giữ nguyên mảng đầu vào", () => {
  const order = [1, 2, 3, 4];
  assert.deepEqual(swapNumberSeats(order, 1, 4), [4, 2, 3, 1]);
  assert.deepEqual(order, [1, 2, 3, 4]);
  assert.equal(swapNumberSeats(order, 2, 2), order);
  assert.equal(swapNumberSeats(order, 2, 5), order);
});
