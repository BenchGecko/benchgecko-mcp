# BenchGecko plugin for Claude Code

Connects Claude Code to BenchGecko's hosted MCP server, `https://benchgecko.ai/api/mcp`: AI model prices per provider, benchmark results with their sources, and BenchGecko's own model tests (the Gecko Tests). Nine read-only tools; no key, no account.

```
/plugin marketplace add BenchGecko/benchgecko-mcp
/plugin install benchgecko@benchgecko
```

Every answer links to the BenchGecko page it comes from. Data BenchGecko collects is CC BY 4.0: credit "Source: BenchGecko" with a link. Benchmark scores keep their original sources, named next to each score.
