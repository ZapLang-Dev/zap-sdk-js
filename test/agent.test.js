import { test } from "node:test";
import assert from "node:assert";
import { ToolRegistry, grantCovers, validateInput } from "../src/agent.js";

function registry() {
  const r = new ToolRegistry({ grants: ["fs.read:./data", "pure:"], maxSteps: 10 });
  r.define({ name: "read_note", inputSchema: { path: "string" }, permission: "fs.read",
    handler: ({ path }) => ({ path, text: "hi" }) });
  r.define({ name: "write_note", inputSchema: { path: "string", content: "string" },
    permission: "fs.write", handler: () => ({ written: true }) });
  r.define({ name: "summarize", inputSchema: { text: "string" }, permission: "pure",
    handler: ({ text }) => text.slice(0, 4) });
  return r;
}

test("granted tool runs, denied tool fails safe, schema error structured", async () => {
  const r = registry();
  assert.strictEqual((await r.call("read_note", { path: "./data/n.txt" }, { resource: "./data/n.txt" })).ok, true);
  assert.strictEqual((await r.call("write_note", { path: "./data/n.txt", content: "x" }, { resource: "./data/n.txt" })).error, "permission_denied");
  const bad = await r.call("summarize", {});
  assert.strictEqual(bad.error, "schema_error"); assert.strictEqual(bad.missing, "text");
  assert.strictEqual(r.audit.length, 3);
  assert.deepStrictEqual(r.audit.map((e) => e.permission), ["allowed", "denied", "not_checked"]);
  assert.match(r.audit[0].input_hash, /^[0-9a-f]{64}$/);
  assert.match(r.audit[0].output_hash, /^[0-9a-f]{64}$/);
});
test("type validation + unknown tool + budget", async () => {
  assert.strictEqual(validateInput({ n: "number" }, { n: "x" }).ok, false);
  const r = new ToolRegistry({ maxSteps: 1 });
  r.define({ name: "pure", handler: () => 1 });
  assert.strictEqual((await r.call("nope")).error, "unknown_tool");
  assert.strictEqual((await r.call("pure")).error, "budget_exceeded");
});
test("grant prefix rules", () => {
  assert.strictEqual(grantCovers(["fs.read:./data"], "fs.read", "./data/a/b"), true);
  assert.strictEqual(grantCovers(["fs.read:./data"], "fs.read", "./database"), false);
  assert.strictEqual(grantCovers(["pure:"], "pure", ""), true);
});
test("timeout + retry", async () => {
  const r = new ToolRegistry({ grants: ["pure:"] });
  let n = 0;
  r.define({ name: "flaky", permission: "pure", retry: 1,
    handler: () => { if (++n === 1) throw new Error("boom"); return "ok"; } });
  r.define({ name: "slow", permission: "pure", timeoutMs: 20,
    handler: () => new Promise((res) => setTimeout(() => res("late"), 200)) });
  assert.strictEqual((await r.call("flaky")).output, "ok");
  assert.strictEqual((await r.call("slow")).error, "timeout");
});
test("replay is deterministic copy", async () => {
  const r = registry();
  await r.call("summarize", { text: "hello" });
  const a = r.replay(); a[0].tool = "mutated";
  assert.strictEqual(r.audit[0].tool, "summarize");
});
