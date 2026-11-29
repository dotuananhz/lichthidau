import { test } from "node:test";
import assert from "node:assert/strict";
import { tasksFor } from "./sync.ts";

test("a regular minute only syncs recent matches", () => {
  assert.deepEqual(tasksFor(new Date("2026-11-28T15:07:00Z")), [{ kind: "recent" }]);
});

test("20:00 UTC also syncs the first competition's standings", () => {
  assert.deepEqual(tasksFor(new Date("2026-11-28T20:00:00Z")), [{ kind: "recent" }, { kind: "standings", code: "PL" }]);
});

test("20:08 UTC syncs the next 7 days, 20:09 adds nothing", () => {
  assert.deepEqual(tasksFor(new Date("2026-11-28T20:08:00Z")), [{ kind: "recent" }, { kind: "upcoming" }]);
  assert.deepEqual(tasksFor(new Date("2026-11-28T20:09:00Z")), [{ kind: "recent" }]);
});
