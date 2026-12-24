export function sha256(value: unknown): string;
export function grantCovers(grants: string[], permission: string, resource?: string): boolean;
export function validateInput(schema?: Record<string, string | { type?: string; required?: boolean }>, input?: Record<string, unknown>): { ok: boolean; error?: string; missing?: string | null; field?: string; expected?: string; message?: string };
export interface ToolDef {
  name: string; description?: string;
  inputSchema?: Record<string, string | { type?: string; required?: boolean }>;
  permission?: string; timeoutMs?: number; retry?: number;
  handler: (input: Record<string, unknown>) => unknown | Promise<unknown>;
}
export interface AuditEvent {
  seq: number; agent_id: string; session_id: string; tool: string;
  input_hash: string; output_hash?: string;
  permission: "allowed" | "denied" | "not_checked";
  status: string; error: string | null; attempts?: number;
}
export type ToolResult =
  | { ok: true; output: unknown }
  | { ok: false; error: string; missing?: string | null; field?: string | null; permission?: string };
export class ToolRegistry {
  constructor(opts?: { grants?: string[]; maxSteps?: number; agentId?: string; sessionId?: string });
  grants: string[]; audit: AuditEvent[];
  define(tool: ToolDef): this;
  list(): Omit<ToolDef, "handler">[];
  call(name: string, input?: Record<string, unknown>, opts?: { resource?: string }): Promise<ToolResult>;
  replay(): AuditEvent[];
}
export default ToolRegistry;
