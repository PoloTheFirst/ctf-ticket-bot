// Verify ESLint's per-file and per-rule counts against the reviewed ceiling.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

function count(ledger) {
  let total = 0;
  for (const rules of Object.values(ledger)) {
    for (const item of Object.values(rules)) {
      assert.ok(Number.isSafeInteger(item.count) && item.count > 0);
      total += item.count;
    }
  }
  return total;
}

test("a malformed or negative suppression count cannot reduce the total", () => {
  for (const value of [-1, "1", 0, null]) {
    assert.throws(() => count({ source: { rule: { count: value } } }));
  }
});

test("legacy suppressions only decrease", () => {
  const file = "eslint-baseline.json";
  const previous = spawnSync("git", ["show", "HEAD^:" + file], { encoding: "utf8" });
  const ledger = existsSync("eslint-suppressions.json")
    ? JSON.parse(readFileSync("eslint-suppressions.json", "utf8"))
    : {};
  const ceiling = JSON.parse(readFileSync(file, "utf8")).count;
  assert.ok(Number.isSafeInteger(ceiling) && ceiling >= 0);
  assert.equal(count(ledger), ceiling, "reduce the baseline when old diagnostics are fixed");
  if (previous.status === 0) assert.ok(ceiling <= JSON.parse(previous.stdout).count);
});
