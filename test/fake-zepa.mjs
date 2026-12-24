#!/usr/bin/env node
// Fake zepa CLI for SDK tests: schema v1 + legacy + usage + run.
const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "--version") { console.log("zepa 2.12.0"); process.exit(0); }
if (cmd === "check") {
  const target = rest[rest.length - 1];
  if (target === "usage") {
    console.log(JSON.stringify({ ok: false, schema: "zepa.check", schema_version: 1, diagnostics: [{ code: "ZEPA-USAGE-001", kind: "UsageError", severity: "error", file: null, line: null, column: null, message: "usage", notes: [], help: null }] }));
    process.exit(2);
  }
  if (target === "legacy-bad") {
    console.log(JSON.stringify({ ok: false, code: "ZEPA-TYPE-001", kind: "TypeError", severity: "error", file: "main.zp", line: 2, column: 5, message: "type mismatch", notes: [], help: "fix it" }));
    process.exit(1);
  }
  if (target === "bad") {
    console.log(JSON.stringify({ ok: false, schema: "zepa.check", schema_version: 1, diagnostics: [{ code: "ZEPA-TYPE-001", kind: "TypeError", severity: "error", file: "main.zp", line: 1, column: 1, message: "type mismatch", notes: [], help: null }] }));
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, schema: "zepa.check", schema_version: 1, diagnostics: [], project: "demo 0.1.0 (main: main.zp)" }));
  process.exit(0);
}
if (cmd === "run") { console.log("hello from zepa"); process.exit(0); }
if (cmd === "doctor") { console.log(JSON.stringify({ schema: "zepa.doctor", schema_version: 1, ok: true, checks: [] })); process.exit(0); }
if (["test","build"].includes(cmd)) { console.log(JSON.stringify({schema:"zepa."+cmd,schema_version:1,ok:true})); process.exit(0); }
if (["init","add","remove","clean","fmt","lint"].includes(cmd)) { console.log(cmd+" ok"); process.exit(0); }
console.error("unknown command"); process.exit(2);
