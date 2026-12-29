# BenchGecko MCP server

A small local bridge to BenchGecko's hosted MCP server. It runs on your machine over stdio and forwards every request to `https://benchgecko.ai/api/mcp`, so any MCP client can ask BenchGecko about AI models: prices per provider, benchmark results with their sources, and BenchGecko's own model tests (the Gecko Tests). Every answer links to the BenchGecko page it comes from, and the detailed answers (model facts, provider prices, comparisons, test results) carry their as-of date.

Read-only · no API key · no account. Needs Node.js 18 or newer, and git: `npx` asks git for the latest version on GitHub.

## Try it on Glama

[![BenchGecko/benchgecko-mcp MCP server](https://glama.ai/mcp/servers/BenchGecko/benchgecko-mcp/badges/score.svg)](https://glama.ai/mcp/servers/BenchGecko/benchgecko-mcp)

The server is listed on [Glama](https://glama.ai/mcp/servers/BenchGecko/benchgecko-mcp): browse its tools, check its quality score, or test it online with the [MCP Inspector](https://glama.ai/mcp/inspector) before you install anything.

## Install

### Claude Desktop

Add this to `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/`, Windows: `%APPDATA%\Claude\`), then restart Claude Desktop:

```json
{
  "mcpServers": {
    "benchgecko": {
      "command": "npx",
      "args": ["-y", "github:BenchGecko/benchgecko-mcp"]
    }
  }
}
```

### Claude Code

```sh
claude mcp add benchgecko -- npx -y github:BenchGecko/benchgecko-mcp
```

### Claude Code plugin

Connects Claude Code to the hosted server, nothing runs on your machine:

```
/plugin marketplace add BenchGecko/benchgecko-mcp
/plugin install benchgecko@benchgecko
```

### Gemini CLI

```sh
gemini extensions install https://github.com/BenchGecko/benchgecko-mcp
```

### Cursor

Add this to `~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (one project):

```json
{
  "mcpServers": {
    "benchgecko": {
      "command": "npx",
      "args": ["-y", "github:BenchGecko/benchgecko-mcp"]
    }
  }
}
```

### VS Code

Add this to `.vscode/mcp.json` in your workspace:

```json
{
  "servers": {
    "benchgecko": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "github:BenchGecko/benchgecko-mcp"]
    }
  }
}
```

### Docker

```sh
docker build -t benchgecko-mcp .
docker run -i --rm benchgecko-mcp
```

### Or connect to the hosted server directly

Clients that support remote MCP servers need no install: connect them to `https://benchgecko.ai/api/mcp` (Streamable HTTP, no key). In Claude Code, for example:

```sh
claude mcp add --transport http benchgecko https://benchgecko.ai/api/mcp
```

## Settings

`BENCHGECKO_MCP_URL` · the MCP endpoint to forward to. Default: `https://benchgecko.ai/api/mcp`.

## Tools

Nine read-only tools, served by the hosted server with the same names, descriptions and input schemas:

- `search_models` · finds models by name, slug or lab, with their slug, BenchGecko score and list price
- `get_model` · core facts for one model: BenchGecko score and rank, list price, price at every provider, benchmark scores with their original sources, Gecko Tests grades
- `cheapest_provider` · every provider serving a model, sorted by input price per 1M tokens, with output price, quantization and uptime over the last day
- `compare_models` · two models side by side: BenchGecko score, list price, cheapest provider, context window, shared benchmark scores, Gecko Tests grades
- `get_gecko_test` · results of one Gecko Test (the tool lists the tests it knows, for example `who-are-you` or `knowledge-horizon`)
- `get_scorecard` · the Gecko Scorecard: a letter grade per test for each model, and an overall Gecko Score once a model has taken at least three tests
- `latest_findings` · the latest notable results found in the Gecko Tests and price data
- `search` · searches models and Gecko Tests, returns ids for `fetch`
- `fetch` · the full record for an id from `search` (`model:<slug>`, `gecko-test:<slug>` or `scorecard`)

## Data and licence

Data BenchGecko collects (prices, provider offers, Gecko Tests) is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): credit "Source: BenchGecko" with a link to [benchgecko.ai](https://benchgecko.ai) or to the page an answer links to. Benchmark scores keep their original sources, named next to each score.

The code in this repository is MIT licensed, see [LICENSE](LICENSE).

Documentation of the hosted server: [benchgecko.ai/api-docs#mcp](https://benchgecko.ai/api-docs#mcp)

## How it works

On start, the bridge connects to the hosted server with the official MCP SDK's Streamable HTTP client. It answers `tools/list` and `tools/call` by forwarding them, and passes names, descriptions, input schemas, annotations and results through unchanged. If the hosted server cannot be reached, the bridge keeps running, says so in plain words (in its log and as a tool error) and tries again on the next request.

## Development

```sh
npm install
npm run compile   # builds dist/index.js from src/index.ts
npm test          # calls the live server over stdio
```

`dist/` is committed on purpose, so `npx github:BenchGecko/benchgecko-mcp` installs without a build step. After changing `src/`, run `npm run compile` and commit `dist/` with it.
