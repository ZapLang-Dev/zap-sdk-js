export interface ZepaDiagnostic {
  code: string | null;
  kind: string | null;
  severity: string;
  file: string | null;
  line: number | null;
  column: number | null;
  message: string;
  notes: string[];
  help: string | null;
}
export interface CheckResult {
  ok: boolean;
  schema: string | null;
  schemaVersion: number | null;
  project: string | null;
  diagnostics: ZepaDiagnostic[];
  exitCode?: number;
}
export interface RawResult { code: number; stdout: string; stderr: string }
export class ZepaCliError extends Error {
  code: number | null;
  diagnostics: ZepaDiagnostic[];
  stdout: string;
  stderr: string;
}
export function parseCheckJson(text: string): CheckResult;
export class ZepaClient {
  constructor(opts?: { binary?: string; binaryArgs?: string[]; timeoutMs?: number; maxOutputBytes?: number; cwd?: string });
  runRaw(args: string[], opts?: { cwd?: string }): Promise<RawResult>;
  check(path?: string, opts?: { cwd?: string }): Promise<CheckResult>;
  run(file: string, args?: string[], opts?: { cwd?: string }): Promise<RawResult>;
  fmt(file: string, opts?: { check?: boolean }, runOpts?: { cwd?: string }): Promise<{ code: number; changed: boolean; stdout: string; stderr: string }>;
  lint(file: string, opts?: { cwd?: string }): Promise<{ code: number; payload: unknown; stdout: string; stderr: string }>;
  doctor(dir?: string, opts?: { cwd?: string }): Promise<{ code: number; payload: unknown; stdout: string; stderr: string }>;
  jsonCommand(args: string[], opts?: { cwd?: string }): Promise<{ code: number; payload: unknown; stdout: string; stderr: string }>;
  test(path?: string, opts?: { cwd?: string }): Promise<{ code: number; payload: unknown; stdout: string; stderr: string }>;
  build(path?: string, opts?: { cwd?: string }): Promise<{ code: number; payload: unknown; stdout: string; stderr: string }>;
  init(name: string, opts?: { cwd?: string }): Promise<RawResult>;
  add(pkg: string, opts?: { cwd?: string }): Promise<RawResult>;
  remove(pkg: string, opts?: { cwd?: string }): Promise<RawResult>;
  clean(path?: string, opts?: { cwd?: string }): Promise<RawResult>;
  version(opts?: { cwd?: string }): Promise<string>;
}
export default ZepaClient;
