# @zaplang/sdk — JavaScript SDK for Zap

Zero-dependency Node (>=18) SDK for the
[Zap](https://github.com/ZapLang-Dev/ZAP-Docs) programming language:
CLI client with structured JSON diagnostics + AI-agent tool SDK.

Status: v0.2.0 scaffold, not yet published to a registry (name/scope
ownership is owner-gated). Requires a `zap` binary on PATH; native
binary assets for v2.11.19 were still being finalized when this was
written, so build-from-source may be needed. Zap B4 acceptance contract
is certified; `self_hosted=false` (shipped CLI is the Rust reference).
The AI-agent registry governs calls made through it only — it is not
an OS sandbox; native `[permissions]` enforcement is a later increment.

## Install (after publish)

```bash
npm install @zaplang/sdk
```

## CLI client

```js
import { ZapClient } from "@zaplang/sdk";
const zap = new ZapClient(); // or { binary: "/path/to/zap", timeoutMs: 30000 }
const result = await zap.check("./my-api");
if (!result.ok) for (const d of result.diagnostics)
  console.log(`${d.file}:${d.line}:${d.column} ${d.code} ${d.message}`);
await zap.run("main.zp", ["--port", "8080"]);
await zap.test("."); await zap.build(".");
await zap.fmt("main.zp", { check: true });
await zap.lint("main.zp"); await zap.doctor("."); await zap.version();
```

| Method | CLI | Result |
|---|---|---|
| check(path) | `zap check --json <path>` | parsed diagnostics (schema v1 + legacy), exit 1 = data, exit 2 = error |
| run(file, args) | `zap run <file> [args]` | raw code/stdout/stderr |
| test(path) / build(path) | `zap test/build --json <path>` | JSON envelope when present, else raw |
| fmt(file, check) | `zap fmt [--check] --json <file>` | changed flag on check |
| lint(file) / doctor(dir) | `zap lint/doctor --json` | JSON envelope when present |
| init/add/remove/clean | same-named CLI commands | raw result |
| version() | `zap --version` | trimmed string |

Exit contract: 0 ok / 1 diagnostics / 2 usage (`ZapCliError`).
No shell, timeout (default 30s), output cap (default 8 MiB).
TypeScript types included.

## AI-agent SDK

Deny-by-default tool registry, same contract in every language:

- Tool: name, description, input schema (field -> type), permission,
  timeout, retry, handler.
- Grants are resource-scoped: `fs.read:./data` covers `./data/x`,
  not `./database`; `pure:` covers pure tools. No grant = denied.
- Invalid input = structured `schema_error` naming the missing field,
  never a crash. Unknown tool and step-budget overflow are also data.
- Every call appends an audit event (schema v1): seq, agent/session
  id, tool, input hash, output hash, permission
  (`allowed`/`denied`/`not_checked`), status, error, attempts.
  Secret values are never logged.
- `replay()` returns the audit sequence for deterministic review.

```js
import { ToolRegistry } from "@zaplang/sdk/agent";
const tools = new ToolRegistry({ grants: ["fs.read:./data", "pure:"] });
tools.define({ name: "read_note", inputSchema: { path: "string" },
  permission: "fs.read", handler: ({ path }) => ({ path }) });
const r = await tools.call("read_note", { path: "./data/n.txt" },
  { resource: "./data/n.txt" }); // { ok: true, output }
console.log(tools.audit); // every call, allowed or denied
```

Docs: [docs/API.md](docs/API.md) · [docs/AI_SDK.md](docs/AI_SDK.md) ·
Examples: `examples/check.mjs`, `examples/agent.mjs` · MIT.
