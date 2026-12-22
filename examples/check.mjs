// node examples/check.mjs [project-dir]
import { ZepaClient } from "../src/index.js";
const zepa = new ZepaClient(); // binary from PATH; pass {binary} to override
console.log(await zepa.version());
const result = await zepa.check(process.argv[2] ?? ".");
if (result.ok) console.log("ok:", result.project);
else for (const d of result.diagnostics) console.log(`${d.file}:${d.line}:${d.column} ${d.code} ${d.message}`);
process.exit(result.ok ? 0 : 1);
