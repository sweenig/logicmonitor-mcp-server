#!/usr/bin/env bash
# AI-assisted tools generated or optimized code for running the Portal Manager shell tests in a container; human developers reviewed, tested, and validated it for security and reproducibility.
#
# Runs portal-manager/tests/lib.test.sh in a throwaway container against a
# read-only mount of the repo, so the host needs only Docker. The container has
# no access to the vault key, .env.enc files or .mcp.json: only the scripts and
# tests are copied in.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
docker run --rm -v "$ROOT/portal-manager/lib.sh:/src/portal-manager/lib.sh:ro" \
  -v "$ROOT/portal-manager/tests:/src/portal-manager/tests:ro" \
  node:22 bash /src/portal-manager/tests/lib.test.sh
