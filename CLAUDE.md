# lm-mcp

A Model Context Protocol (MCP) server for LogicMonitor, written in TypeScript (Node 18+). It exposes LogicMonitor's REST API as MCP tools, plus knowledge resources and prompts, over STDIO, SSE or streamable HTTP. See `README.md` for features, configuration and the Portal Manager.

## Layout

- `src/api/`: tool definitions (`tools.ts`), request handlers (`handlers.ts`) and the LogicMonitor client (`client.ts`).
- `src/servers/`: the server and transports, authentication and the entry point (`index.ts`).
- `src/utils/`: helpers and shared utilities.
- `portal-manager/`: scripts and web UI for running one container per LogicMonitor portal.

## Build and test

```bash
npm ci
npm run build     # tsc
npm test          # runs the build first (pretest), then jest
```

`src/servers/auth.e2e.test.ts` starts `build/servers/index.js` on ports 13000-13003, so the build must exist; `npm test` takes care of that. `npm run test:watch` and `npm run test:coverage` skip the build, so run `npm run build` first.

## Version

`VERSION` (repo root) holds the release version as MAJOR.MINOR, for example `2.0`; tags are `v2.0`. Most releases are minor; a major release marks a breaking or far-reaching change. `package.json` and `package-lock.json` carry it as `MAJOR.MINOR.0` (npm needs three parts); a test fails if they drift. The server reports it in the MCP handshake and `/health`, and the image is built by `portal-manager/build-image.sh`, which sets the image version label and tags `:latest` and `:<version>`. `list-portals.sh` shows each portal's version. Releases are cut with the `/release-lm-mcp` skill; do not edit the version by hand.

## Conventions

- Add an entry under `## [Unreleased]` in `CHANGELOG.md` for each user-visible change.
- New or changed tool arguments need a matching update to the tool's `inputSchema` and description in `src/api/tools.ts`, plus a handler test.
