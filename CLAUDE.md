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

`VERSION` (repo root) holds the release version as MAJOR.MINOR, for example `2.1`; tags are `v2.1`. `package.json` and `package-lock.json` carry it as `MAJOR.MINOR.0` (npm needs three parts); a test fails if they drift. The server reports it in the MCP handshake and `/health`, and the image is built by `portal-manager/build-image.sh`, which sets the image version label and tags `:latest` and `:<version>`. `list-portals.sh` shows each portal's version.

**Every card with a user-visible change is its own minor release** (2.1, 2.2, ...). A card that adds no CHANGELOG entry (a docs or skill-only change) does not bump. A major bump (3.0) marks a breaking or far-reaching change: propose it to the user and let them decide; `/release-lm-mcp <version>` cuts a named version. Do not edit the version by hand outside these steps.

### Bump the version for a card

Done once per card, on the card's branch (not on `main`), by `/deploy` the first time it deploys the branch (so the image and the portals report the new version) or by `/finish-up` if no deploy happened. Skip when `VERSION` is already ahead of the latest tag (`git tag --sort=-v:refname | head -1`): this branch has been bumped.

1. The card has a user-visible change, so `## [Unreleased]` in `CHANGELOG.md` has its entry (add it if missing). Nothing under Unreleased: no bump.
2. Next version: the latest tag's `MAJOR.MINOR` with MINOR + 1 (or the version the user named). Refuse one that already has a tag.
3. Write it to `VERSION` (one line), and `MAJOR.MINOR.0` to `package.json` (`"version"`) and `package-lock.json` (the top `"version"` and `packages[""].version`).
4. In `CHANGELOG.md` rename `## [Unreleased]` to `## [v<version>] - <today, YYYY-MM-DD>` and add a new empty `## [Unreleased]` above it. A CHANGELOG line added later for the same card (after the bump) goes under that version's heading, not Unreleased.

`/finish-up` commits these files with the card, merges, tags `v<version>` on the merge and pushes `main` and the tag.

## Conventions

- Add an entry under `## [Unreleased]` in `CHANGELOG.md` for each user-visible change; the card's version bump (see Version) turns it into the next release section.
- New or changed tool arguments need a matching update to the tool's `inputSchema` and description in `src/api/tools.ts`, plus a handler test.
