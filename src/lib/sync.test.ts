import { test } from "node:test";
import assert from "node:assert/strict";
import { tasksFor } from "./sync.ts";

test("phút bình thường chỉ lấy trận gần đây", () => {
  assert.deepEqual(tasksFor(new Date("2026-11-28T15:07:00Z")), [{ kind: "recent" }]);
});

test("20:00 UTC lấy thêm BXH giải đầu tiên", () => {
  assert.deepEqual(tasksFor(new Date("2026-11-28T20:00:00Z")), [{ kind: "recent" }, { kind: "standings", code: "PL" }]);
});

test("20:12 UTC lấy lịch 10 ngày tới, 20:13 không làm thêm gì", () => {
  assert.deepEqual(tasksFor(new Date("2026-11-28T20:12:00Z")), [{ kind: "recent" }, { kind: "upcoming" }]);
  assert.deepEqual(tasksFor(new Date("2026-11-28T20:13:00Z")), [{ kind: "recent" }]);
});
