#!/usr/bin/env bash
# AI-assisted tools generated or optimized code for building the lm-mcp portal image with its release version; human developers reviewed, tested, and validated it for security and reproducibility.
# Build the portal image from the repo and tag it with the release version from the VERSION file
# (for example 2.0) as well as :latest, so a running portal can say which release it runs.
#
#   ./build-image.sh

set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="$(tr -d '[:space:]' < "$REPO_ROOT/VERSION")"
if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+$ ]]; then
  echo "VERSION must be MAJOR.MINOR (for example 2.0), got: '$VERSION'" >&2
  exit 1
fi
docker build --build-arg "VERSION=$VERSION" \
  -t "logicmonitor-mcp-server:latest" -t "logicmonitor-mcp-server:$VERSION" "$REPO_ROOT"
echo "Built logicmonitor-mcp-server:$VERSION (also :latest)"
