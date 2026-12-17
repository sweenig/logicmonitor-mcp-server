#!/usr/bin/env bash
# List all portals managed by this toolset, their port, RO/RW mode, and
# whether their container is currently running.
#
#   ./list-portals.sh
#   ./list-portals.sh --json

set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=./lib.sh
source "$SCRIPT_DIR/lib.sh"

JSON="false"
if [[ "${1:-}" == "--json" ]]; then
  JSON="true"
fi

mkdir -p "$PORTALS_DIR"

rows=()
for dir in "$PORTALS_DIR"/*/; do
  [[ -d "$dir" ]] || continue
  name="$(basename "$dir")"
  enc="$(enc_file "$name")"
  compose="$(compose_file "$name")"
  [[ -f "$enc" && -f "$compose" ]] || continue

  port_unreadable="false"
  port="$(compose_port "$compose")" || { port="-"; port_unreadable="true"; }

  if ! check_env_readable "$name"; then
    # Permission denied is reported loudly (check_env_readable already wrote
    # to stderr) and flagged in its own row - NOT silently shown as
    # read-write/no-auth, which would be actively misleading.
    rows+=("$name|$port|ERROR|ERROR|permission denied reading secrets|false|0|0|-")
    continue
  fi
  if [[ "$port_unreadable" == "true" ]]; then
    # No port means the portal cannot be started or reached; say so, keep listing the others.
    rows+=("$name|$port|ERROR|ERROR|port unreadable in $compose|false|0|0|-")
    continue
  fi

  readonly_val="$(get_encrypted_env_var "$name" "MCP_READ_ONLY")"
  has_bearer="false"
  [[ -n "$(get_encrypted_env_var "$name" "MCP_BEARER_TOKEN")" ]] && has_bearer="true"

  rate_max="$(get_encrypted_env_var "$name" "MCP_RATE_LIMIT_MAX")"
  rate_window="$(get_encrypted_env_var "$name" "MCP_RATE_LIMIT_WINDOW_SECONDS")"
  rate_max="${rate_max:-500}"
  rate_window="${rate_window:-900}"

  status="stopped"
  image_outdated="false"
  version="-"
  if docker inspect "$(container_name "$name")" > /dev/null 2>&1; then
    running="$(docker inspect -f '{{.State.Running}}' "$(container_name "$name")" 2>/dev/null || echo "false")"
    if [[ "$running" == "true" ]]; then
      health="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}n/a{{end}}' "$(container_name "$name")" 2>/dev/null || echo "n/a")"
      status="running ($health)"
      # The release version the container was built with (an image label set by build-image.sh).
      version="$(docker inspect -f '{{index .Config.Labels "org.opencontainers.image.version"}}' "$(container_name "$name")" 2>/dev/null || true)"
      [[ -z "$version" || "$version" == "unknown" ]] && version="?"
      # The container keeps running the image it was created from, even after the image tag is rebuilt.
      container_image="$(docker inspect -f '{{.Image}}' "$(container_name "$name")" 2>/dev/null || true)"
      current_image="$(docker image inspect -f '{{.Id}}' "$IMAGE_TAG" 2>/dev/null || true)"
      if [[ -n "$container_image" && -n "$current_image" && "$container_image" != "$current_image" ]]; then
        image_outdated="true"
      fi
    fi
  fi

  rows+=("$name|$port|$readonly_val|$has_bearer|$status|$image_outdated|$rate_max|$rate_window|$version")
done

if [[ "$JSON" == "true" ]]; then
  echo "["
  first="true"
  for row in "${rows[@]:-}"; do
    [[ -z "$row" ]] && continue
    IFS='|' read -r name port readonly_val has_bearer status image_outdated rate_max rate_window version <<< "$row"
    [[ "$first" == "false" ]] && echo ","
    first="false"
    if [[ "$readonly_val" == "ERROR" ]]; then
      [[ "$port" == "-" ]] && port="null"
      printf '  {"name": "%s", "port": %s, "error": "%s"}' "$name" "$port" "$status"
    else
      printf '  {"name": "%s", "port": %s, "readOnly": %s, "authenticated": %s, "status": "%s", "version": "%s", "imageOutdated": %s, "rateLimitMax": %s, "rateLimitWindowSeconds": %s}' \
        "$name" "$port" "$readonly_val" "$has_bearer" "$status" "$version" "$image_outdated" "$rate_max" "$rate_window"
    fi
  done
  echo ""
  echo "]"
else
  if [[ "${#rows[@]}" -eq 0 ]]; then
    echo "No portals found in $PORTALS_DIR/. Run add-portal.sh to create one."
    exit 0
  fi
  printf "%-20s %-6s %-10s %-14s %-8s %s\n" "NAME" "PORT" "MODE" "AUTH" "VERSION" "STATUS"
  for row in "${rows[@]}"; do
    IFS='|' read -r name port readonly_val has_bearer status image_outdated rate_max rate_window version <<< "$row"
    if [[ "$readonly_val" == "ERROR" ]]; then
      printf "%-20s %-6s %-10s %-14s %-8s %s\n" "$name" "$port" "ERROR" "ERROR" "-" "$status"
      continue
    fi
    mode="read-write"
    [[ "$readonly_val" == "true" ]] && mode="read-only"
    auth="none"
    [[ "$has_bearer" == "true" ]] && auth="bearer token"
    [[ "$image_outdated" == "true" ]] && status="$status [image outdated - restart to pick up the rebuilt image]"
    printf "%-20s %-6s %-10s %-14s %-8s %s\n" "$name" "$port" "$mode" "$auth" "$version" "$status"
  done
fi
