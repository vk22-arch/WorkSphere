import test from "node:test";
import assert from "node:assert/strict";

test("smoke test: task status vocabulary is stable", () => {
  const statuses = ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"];
  assert.equal(statuses.includes("DONE"), true);
  assert.equal(statuses.length, 4);
});
