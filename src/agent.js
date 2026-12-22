// @zepalang/sdk/agent — AI-agent tool contract, deny-by-default
// permissions, structured schema errors, audit log (schema v1).
// Reference implementation in the host language: it governs calls made
// THROUGH this registry only. It is not an OS sandbox; native runtime
// enforcement of [permissions] in zepa.toml is a separate increment.
import { createHash } from "node:crypto";

export function sha256(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? null);
  return createHash("sha256").update(text).digest("hex");
}

/** Grant "fs.read:./data" covers resource "./data" and "./data/x". */
export function grantCovers(grants, permission, resource = "") {
  const wanted = `${permission}:${resource}`;
  return grants.some((g) => g === wanted || wanted.startsWith(`${g}/`) ||
    (resource === "" && g === `${permission}:`));
}

const TYPE_CHECKS = {
  string: (v) => typeof v === "string",
  number: (v) => typeof v === "number" && Number.isFinite(v),
  boolean: (v) => typeof v === "boolean",
  array: (v) => Array.isArray(v),
  object: (v) => v !== null && typeof v === "object" && !Array.isArray(v),
};

/** inputSchema: {field: "string"|"number"|...} or {field:{type,required}} */
export function validateInput(schema = {}, input = {}) {
  if (input === null || typeof input !== "object" || Array.isArray(input))
    return { ok: false, error: "schema_error", missing: null, message: "input must be an object" };
  for (const [field, spec] of Object.entries(schema)) {
    const type = typeof spec === "string" ? spec : spec.type;
    const required = typeof spec === "string" ? true : spec.required !== false;
    if (!(field in input)) {
      if (required) return { ok: false, error: "schema_error", missing: field };
      continue;
    }
    if (type && TYPE_CHECKS[type] && !TYPE_CHECKS[type](input[field]))
      return { ok: false, error: "schema_error", missing: null, field, expected: type };
  }
  return { ok: true };
}

export class ToolRegistry {
  constructor({ grants = [], maxSteps = 50, agentId = "agent", sessionId = "session" } = {}) {
    this.grants = [...grants];
    this.maxSteps = maxSteps;
    this.agentId = agentId;
    this.sessionId = sessionId;
    this.tools = new Map();
    this.audit = [];
  }

  /** define({name, description, inputSchema, permission, timeoutMs, retry, handler}) */
  define(tool) {
    if (!tool?.name || typeof tool.handler !== "function")
      throw new TypeError("tool needs name and handler function");
    this.tools.set(tool.name, { permission: "pure", timeoutMs: 5000, retry: 0, ...tool });
    return this;
  }

  list() {
    return [...this.tools.values()].map(({ handler, ...rest }) => rest);
  }

  async call(name, input = {}, { resource = "" } = {}) {
    const seq = this.audit.length + 1;
    const base = { seq, agent_id: this.agentId, session_id: this.sessionId,
      tool: name, input_hash: sha256(input) };
    const record = (entry, result) => { this.audit.push({ ...base, ...entry }); return result; };

    if (seq > this.maxSteps)
      return record({ permission: "not_checked", status: "budget_exceeded", error: "max_steps" },
        { ok: false, error: "budget_exceeded" });
    const tool = this.tools.get(name);
    if (!tool)
      return record({ permission: "not_checked", status: "unknown_tool", error: name },
        { ok: false, error: "unknown_tool" });
    const check = validateInput(tool.inputSchema, input);
    if (!check.ok)
      return record({ permission: "not_checked", status: "schema_error", error: check.missing ?? check.field },
        { ok: false, error: "schema_error", missing: check.missing, field: check.field ?? null });
    if (!grantCovers(this.grants, tool.permission, resource))
      return record({ permission: "denied", status: "permission_denied", error: tool.permission },
        { ok: false, error: "permission_denied", permission: tool.permission });

    let lastError;
    for (let attempt = 0; attempt <= tool.retry; attempt++) {
      try {
        const output = await Promise.race([
          Promise.resolve().then(() => tool.handler(input)),
          new Promise((_, reject) => setTimeout(
            () => reject(Object.assign(new Error("timeout"), { code: "timeout" })), tool.timeoutMs)),
        ]);
        return record({ permission: "allowed", status: "ok", error: null,
          output_hash: sha256(output), attempts: attempt + 1 },
          { ok: true, output });
      } catch (err) { lastError = err; }
    }
    const code = lastError?.code === "timeout" ? "timeout" : "tool_error";
    return record({ permission: "allowed", status: code, error: String(lastError?.message ?? lastError) },
      { ok: false, error: code });
  }

  /** Deterministic replay view: audit without wall-clock fields. */
  replay() { return this.audit.map((e) => ({ ...e })); }
}
export default ToolRegistry;
