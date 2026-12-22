# @zepalang/sdk API

| Method | CLI | Result |
|---|---|---|
| check(path) | `zepa check --json <path>` | parsed diagnostics (schema v1 + legacy), exit 1 = data, exit 2 = error |
| run(file, args) | `zepa run <file> [args]` | raw code/stdout/stderr |
| test(path) / build(path) | `zepa test/build --json <path>` | JSON envelope when present, else raw |
| fmt(file, check) | `zepa fmt [--check] --json <file>` | changed flag on check |
| lint(file) / doctor(dir) | `zepa lint/doctor --json` | JSON envelope when present |
| init/add/remove/clean | same-named CLI commands | raw result |
| version() | `zepa --version` | trimmed string |

`parseCheckJson(text)` normalizes legacy flattened and schema-v1
payloads. `ZepaCliError` carries `code`, `diagnostics`, `stdout`,
`stderr`. `runRaw(args)` is the escape hatch for new CLI commands.
