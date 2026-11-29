import { test } from "node:test";
import assert from "node:assert/strict";
import { vnToday, vnDayRangeUtc, addDays, formatKickoff } from "./time.ts";

test("vnToday rolls over to the next day at 17:00 UTC", () => {
  assert.equal(vnToday(new Date("2026-11-28T16:59:59Z")), "2026-11-28");
  assert.equal(vnToday(new Date("2026-11-28T17:00:00Z")), "2026-11-29");
});

test("vnDayRangeUtc starts at 17:00 UTC the previous day", () => {
  assert.deepEqual(vnDayRangeUtc("2026-11-29"), {
    start: "2026-11-28T17:00:00.000Z",
    end: "2026-11-29T17:00:00.000Z",
  });
});

test("a 20:00 UTC kickoff shows as 03:00 the next morning in Vietnam", () => {
  assert.equal(formatKickoff("2026-11-28T20:00:00Z"), "03:00");
});

test("addDays crosses month boundaries", () => {
  assert.equal(addDays("2026-11-30", 1), "2026-12-01");
  assert.equal(addDays("2026-12-01", -1), "2026-11-30");
});
