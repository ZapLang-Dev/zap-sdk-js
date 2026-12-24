import { ToolRegistry } from "../src/agent.js";
const tools = new ToolRegistry({ grants: ["fs.read:./data", "pure:"] });
tools.define({ name: "read_note", inputSchema: { path: "string" },
  permission: "fs.read", handler: ({ path }) => ({ path, text: "hello" }) });
tools.define({ name: "write_note", inputSchema: { path: "string", content: "string" },
  permission: "fs.write", handler: () => ({ written: true }) });
console.log(await tools.call("read_note", { path: "./data/n.txt" }, { resource: "./data/n.txt" }));
console.log(await tools.call("write_note", { path: "./data/n.txt", content: "x" }, { resource: "./data/n.txt" }));
console.log(JSON.stringify(tools.audit, null, 2));
