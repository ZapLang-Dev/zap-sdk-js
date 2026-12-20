# @zaplang/sdk API

| Method | CLI | Result |
|---|---|---|
| check(path) | `zap check --json <path>` | parsed diagnostics (schema v1 + legacy), exit 1 = data, exit 2 = error |
| run(file, args) | `zap run <file> [args]` | raw code/stdout/stderr |
| test(path) / build(path) | `zap test/build --json <path>` | JSON envelope when present, else raw |
| fmt(file, check) | `zap fmt [--check] --json <file>` | changed flag on check |
| lint(file) / doctor(dir) | `zap lint/doctor --json` | JSON envelope when present |
| init/add/remove/clean | same-named CLI commands | raw result |
| version() | `zap --version` | trimmed string |

`parseCheckJson(text)` normalizes legacy flattened and schema-v1
payloads. `ZapCliError` carries `code`, `diagnostics`, `stdout`,
`stderr`. `runRaw(args)` is the escape hatch for new CLI commands.
