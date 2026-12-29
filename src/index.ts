#!/usr/bin/env node
/**
 * benchgecko-mcp · a local stdio MCP server that forwards to BenchGecko's hosted
 * MCP server. Tool names, descriptions, input schemas, annotations and results
 * come from the hosted server unchanged.
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
// The low-level Server: the tool schemas arrive from the hosted server as plain JSON Schema.
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";

const VERSION = "1.0.0";
const DEFAULT_URL = "https://benchgecko.ai/api/mcp";
const CONNECT_TIMEOUT_MS = 15_000;

const log = (message: string) => console.error(`benchgecko-mcp: ${message}`);

const configuredUrl = process.env.BENCHGECKO_MCP_URL?.trim() || DEFAULT_URL;
let endpoint: URL;
try {
  endpoint = new URL(configuredUrl);
} catch {
  log(`BENCHGECKO_MCP_URL is not a valid URL: "${configuredUrl}"`);
  process.exit(1);
}

/** Text for people: fetch keeps the useful part (ENOTFOUND, ECONNREFUSED) in error.cause. */
function unreachable(error: unknown): string {
  let reason = error instanceof Error ? error.message : String(error);
  const cause = error instanceof Error ? (error.cause as { message?: string; code?: string } | undefined) : undefined;
  const detail = cause?.message || cause?.code;
  if (detail && !reason.includes(detail)) reason += ` (${detail})`;
  return (
    `Could not reach BenchGecko at ${endpoint.href}: ${reason}. ` +
    "Check your internet connection, or BENCHGECKO_MCP_URL if you set it, and try again."
  );
}

async function openRemote(): Promise<Client> {
  const client = new Client({ name: "benchgecko-mcp", version: VERSION });
  const transport = new StreamableHTTPClientTransport(endpoint, {
    requestInit: { headers: { "User-Agent": `benchgecko-mcp/${VERSION}` } },
  });
  try {
    await client.connect(transport, { timeout: CONNECT_TIMEOUT_MS });
  } catch (error) {
    throw new Error(unreachable(error));
  }
  return client;
}

let remote: Promise<Client> | undefined;

/** One connection to the hosted server, opened at start; after a failure the next request tries again. */
function connectRemote(): Promise<Client> {
  if (!remote) {
    const attempt = openRemote();
    remote = attempt;
    attempt.catch(() => {
      if (remote === attempt) remote = undefined;
    });
  }
  return remote;
}

/** Runs one request on the hosted server. Its protocol errors keep their code, message and data. */
async function forward<T>(call: (client: Client) => Promise<T>): Promise<T> {
  const client = await connectRemote();
  try {
    return await call(client);
  } catch (error) {
    const lost = error instanceof McpError && (error.code === ErrorCode.RequestTimeout || error.code === ErrorCode.ConnectionClosed);
    if (!(error instanceof McpError) || lost) throw new Error(unreachable(error));
    error.message = error.message.replace(/^MCP error -?\d+: /, ""); // the hosted server's own words
    throw error;
  }
}

async function main(): Promise<void> {
  let instructions: string | undefined;
  try {
    instructions = (await connectRemote()).getInstructions();
  } catch (error) {
    log(`${(error as Error).message} The bridge keeps running and connects again on the next request.`);
  }

  const server = new Server(
    { name: "benchgecko", title: "BenchGecko", version: VERSION, websiteUrl: "https://benchgecko.ai" },
    { capabilities: { tools: {} }, instructions },
  );

  server.setRequestHandler(ListToolsRequestSchema, (request) => forward((client) => client.listTools(request.params)));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    try {
      return await forward((client) => client.callTool(request.params));
    } catch (error) {
      // Unknown tool or bad arguments: the same JSON-RPC error the hosted server sent.
      if (error instanceof McpError) throw error;
      // Hosted server out of reach: a tool error, so the model can tell the person.
      return { content: [{ type: "text" as const, text: (error as Error).message }], isError: true };
    }
  });

  await server.connect(new StdioServerTransport());
  log(`ready · forwarding to ${endpoint.href}`);
}

main().catch((error) => {
  log(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
