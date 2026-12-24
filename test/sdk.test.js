import { test } from "node:test";
import assert from "node:assert";
import { fileURLToPath } from "node:url";
import { ZepaClient, ZepaCliError, parseCheckJson } from "../src/index.js";

const fake = fileURLToPath(new URL("./fake-zepa.mjs", import.meta.url));
// Invoke fake via Node itself: web upload / git may drop its exec bit + shebang reliance.
const client = new ZepaClient({ binary: process.execPath, binaryArgs: [fake] });

test("check ok schema v1", async () => {
  const r = await client.check("good");
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.schemaVersion, 1);
  assert.deepStrictEqual(r.diagnostics, []);
});
test("check failure diagnostics", async () => {
  const r = await client.check("bad");
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.diagnostics[0].code, "ZEPA-TYPE-001");
  assert.strictEqual(r.exitCode, 1);
});
test("legacy flattened payload normalized", async () => {
  const r = await client.check("legacy-bad");
  assert.strictEqual(r.schemaVersion, null);
  assert.strictEqual(r.diagnostics[0].line, 2);
});
test("usage exit 2 throws", async () => {
  await assert.rejects(() => client.check("usage"), ZepaCliError);
});
test("run + version + doctor", async () => {
  assert.match((await client.run("main.zp")).stdout, /hello from zepa/);
  assert.strictEqual(await client.version(), "zepa 2.12.0");
  assert.strictEqual((await client.doctor()).payload.ok, true);
});
test("parseCheckJson rejects non-JSON", () => {
  assert.throws(() => parseCheckJson("nope"), ZepaCliError);
});
test("test/build/init/add/remove/clean/fmt/lint", async () => {
  assert.strictEqual((await client.test(".")).payload.ok, true);
  assert.strictEqual((await client.build(".")).payload.schema, "zepa.build");
  assert.match((await client.init("demo")).stdout, /init ok/);
  assert.match((await client.add("pkg")).stdout, /add ok/);
  assert.match((await client.remove("pkg")).stdout, /remove ok/);
  assert.match((await client.clean(".")).stdout, /clean ok/);
  assert.strictEqual((await client.fmt("main.zp", { check: true })).changed, false);
  assert.strictEqual((await client.lint("main.zp")).code, 0);
});
