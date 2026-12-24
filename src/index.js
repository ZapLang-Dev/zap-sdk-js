// @zepalang/sdk — zero-dependency wrapper around the zepa CLI.
// Parses both legacy `check --json` (flattened diagnostic) and schema v1
// ({schema:"zepa.check", schema_version:1, diagnostics[]}). No shell,
// timeout + output caps, structured errors. Requires a zepa binary.
import { spawn } from "node:child_process";

export class ZepaCliError extends Error {
  constructor(message, { code = null, diagnostics = [], stdout = "", stderr = "" } = {}) {
    super(message);
    this.name = "ZepaCliError";
    this.code = code; // process exit code (0 ok / 1 diagnostics / 2 usage)
    this.diagnostics = diagnostics;
    this.stdout = stdout;
    this.stderr = stderr;
  }
}

export function parseCheckJson(text) {
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new ZepaCliError("zepa check --json did not return JSON", { stdout: text });
  }
  if (Array.isArray(payload.diagnostics)) {
    return {
      ok: Boolean(payload.ok),
      schema: payload.schema ?? null,
      schemaVersion: payload.schema_version ?? null,
      project: payload.project ?? null,
      diagnostics: payload.diagnostics,
    };
  }
  // Legacy flattened shape.
  const diagnostics = payload.ok
    ? []
    : [{
        code: payload.code ?? null,
        kind: payload.kind ?? null,
        severity: payload.severity ?? "error",
        file: payload.file ?? null,
        line: payload.line ?? null,
        column: payload.column ?? null,
        message: payload.message ?? payload.error ?? "check failed",
        notes: payload.notes ?? [],
        help: payload.help ?? null,
      }];
  return {
    ok: Boolean(payload.ok),
    schema: null,
    schemaVersion: null,
    project: payload.project ?? null,
    diagnostics,
  };
}

export class ZepaClient {
  constructor({ binary = "zepa", binaryArgs = [], timeoutMs = 30000, maxOutputBytes = 8 * 1024 * 1024, cwd } = {}) {
    this.binary = binary;
    this.binaryArgs = binaryArgs;
    this.timeoutMs = timeoutMs;
    this.maxOutputBytes = maxOutputBytes;
    this.cwd = cwd;
  }

  runRaw(args, { cwd } = {}) {
    return new Promise((resolve, reject) => {
      const child = spawn(this.binary, [...this.binaryArgs, ...args], { cwd: cwd ?? this.cwd, shell: false });
      let stdout = "";
      let stderr = "";
      let size = 0;
      const timer = setTimeout(() => {
        child.kill("SIGKILL");
        reject(new ZepaCliError(`zepa ${args[0]} timed out after ${this.timeoutMs}ms`));
      }, this.timeoutMs);
      const onData = (buf, isErr) => {
        size += buf.length;
        if (size > this.maxOutputBytes) {
          clearTimeout(timer);
          child.kill("SIGKILL");
          reject(new ZepaCliError(`zepa ${args[0]} output exceeded ${this.maxOutputBytes} bytes`));
          return;
        }
        if (isErr) stderr += buf.toString();
        else stdout += buf.toString();
      };
      child.stdout.on("data", (b) => onData(b, false));
      child.stderr.on("data", (b) => onData(b, true));
      child.on("error", (err) => {
        clearTimeout(timer);
        reject(new ZepaCliError(`cannot start zepa binary '${this.binary}': ${err.message}`));
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        resolve({ code: code ?? -1, stdout, stderr });
      });
    });
  }

  /** zepa check --json <path> -> {ok, schema, schemaVersion, project, diagnostics[]} */
  async check(path = ".", opts) {
    const { code, stdout, stderr } = await this.runRaw(["check", "--json", path], opts);
    if (code === 2) throw new ZepaCliError("zepa check usage error", { code, stdout, stderr });
    const result = parseCheckJson(stdout);
    result.exitCode = code;
    return result;
  }

  /** zepa run <file> [args...] -> {code, stdout, stderr} (nonzero is data, not throw) */
  async run(file, args = [], opts) {
    return this.runRaw(["run", file, ...args], opts);
  }

  /** zepa fmt [--check] [--json] <file> */
  async fmt(file, { check = false } = {}, opts) {
    const args = ["fmt", ...(check ? ["--check"] : []), "--json", file];
    const { code, stdout, stderr } = await this.runRaw(args, opts);
    return { code, changed: code === 1 && check, stdout, stderr };
  }

  /** zepa lint --json <file> -> parsed envelope when JSON, else raw */
  async lint(file, opts) {
    const { code, stdout, stderr } = await this.runRaw(["lint", "--json", file], opts);
    let payload = null;
    try { payload = JSON.parse(stdout); } catch { /* legacy text lint */ }
    return { code, payload, stdout, stderr };
  }

  /** zepa doctor --json [dir] */
  async doctor(dir, opts) {
    const args = ["doctor", "--json", ...(dir ? [dir] : [])];
    const { code, stdout, stderr } = await this.runRaw(args, opts);
    let payload = null;
    try { payload = JSON.parse(stdout); } catch { /* older CLI without doctor */ }
    return { code, payload, stdout, stderr };
  }

  /** Generic JSON-envelope command (test/build/...): payload null on legacy text. */
  async jsonCommand(args, opts) {
    const { code, stdout, stderr } = await this.runRaw(args, opts);
    let payload = null;
    try { payload = JSON.parse(stdout); } catch { /* legacy text output */ }
    return { code, payload, stdout, stderr };
  }
  async test(path = ".", opts) { return this.jsonCommand(["test", "--json", path], opts); }
  async build(path = ".", opts) { return this.jsonCommand(["build", "--json", path], opts); }
  async init(name, opts) { return this.runRaw(["init", name], opts); }
  async add(pkg, opts) { return this.runRaw(["add", pkg], opts); }
  async remove(pkg, opts) { return this.runRaw(["remove", pkg], opts); }
  async clean(path = ".", opts) { return this.runRaw(["clean", path], opts); }

  async version(opts) {
    const { code, stdout, stderr } = await this.runRaw(["--version"], opts);
    if (code !== 0) throw new ZepaCliError("zepa --version failed", { code, stdout, stderr });
    return stdout.trim();
  }
}

export default ZepaClient;
