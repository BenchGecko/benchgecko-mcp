# benchgecko-mcp · stdio MCP server that forwards to https://benchgecko.ai/api/mcp
#   docker build -t benchgecko-mcp .
#   docker run -i --rm benchgecko-mcp
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci
COPY src ./src
RUN npm run compile && npm prune --omit=dev

FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/index.js"]
