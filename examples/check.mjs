// node examples/check.mjs [project-dir]
import { ZapClient } from "../src/index.js";
const zap = new ZapClient(); // binary from PATH; pass {binary} to override
console.log(await zap.version());
const result = await zap.check(process.argv[2] ?? ".");
if (result.ok) console.log("ok:", result.project);
else for (const d of result.diagnostics) console.log(`${d.file}:${d.line}:${d.column} ${d.code} ${d.message}`);
process.exit(result.ok ? 0 : 1);
