// Smoke test against the live hosted server, over stdio like an MCP client.
// Usage: node test/smoke.mjs [command ...args]   (default: node dist/index.js)
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const [command, ...args] =
  process.argv.length > 2
    ? process.argv.slice(2)
    : [process.execPath, fileURLToPath(new URL("../dist/index.js", import.meta.url))];

const client = new Client({ name: "benchgecko-mcp-smoke", version: "1.0.0" });
await client.connect(new StdioClientTransport({ command, args, env: { ...process.env } }));

const { tools } = await client.listTools();
console.log(`tools/list: ${tools.length} tools · ${tools.map((tool) => tool.name).join(", ")}`);
if (tools.length !== 9) throw new Error(`expected 9 tools, got ${tools.length}`);

async function call(name, input) {
  const result = await client.callTool({ name, arguments: input });
  const text = result.content.filter((block) => block.type === "text").map((block) => block.text).join("\n");
  console.log(`\n${name} ${JSON.stringify(input)}${result.isError ? " · isError" : ""}`);
  console.log(text.split("\n").slice(0, 4).join("\n"));
  if (result.isError) throw new Error(`${name} returned an error`);
  return result;
}

const found = await call("search_models", { query: "claude" });
await call("cheapest_provider", { model: found.structuredContent.results[0].slug });
await call("get_gecko_test", { test: "who-are-you", limit: 3 });

await client.close();
console.log("\nok");
