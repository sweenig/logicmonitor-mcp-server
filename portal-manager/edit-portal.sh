#!/usr/bin/env bash
# Edit an existing portal's settings and recreate its container.
#
#   ./edit-portal.sh --name acme --readonly false
#   ./edit-portal.sh --name acme --rotate-token          # new LM_BEARER_TOKEN (prompted, hidden)
#   ./edit-portal.sh --name acme --rotate-bearer-token   # new MCP_BEARER_TOKEN (auto-generated)
#   ./edit-portal.sh --name acme --port 3010
#   ./edit-portal.sh --name acme --rate-limit-max 2000 --rate-limit-window 900

set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=./lib.sh
source "$SCRIPT_DIR/lib.sh"

NAME=""
NEW_READONLY=""
NEW_PORT=""
NEW_RATE_MAX=""
NEW_RATE_WINDOW=""
ROTATE_TOKEN="false"
NEW_TOKEN_FLAG="${PORTAL_ROTATE_TOKEN:-}"
ROTATE_BEARER_TOKEN="false"
REBUILD_IMAGE="false"
JSON_OUTPUT="false"

usage() {
  cat <<EOF
Usage: $0 --name NAME [--readonly true|false] [--port PORT] [--rate-limit-max N] [--rate-limit-window SECONDS] [--rotate-token [--token TOKEN]] [--rotate-bearer-token] [--rebuild-image] [--json]

  --name NAME              Portal to edit (required).
  --readonly BOOL          Change MCP_READ_ONLY.
  --port PORT              Move the portal to a different host port.
  --rate-limit-max N       Requests allowed per client IP per window (MCP_RATE_LIMIT_MAX, default 500).
  --rate-limit-window SEC  Rate limit window in seconds (MCP_RATE_LIMIT_WINDOW_SECONDS, default 900).
  --rotate-token           Set a new LM_BEARER_TOKEN. Value comes from --token,
                           or the PORTAL_ROTATE_TOKEN env var (preferred for
                           programmatic callers), or a hidden prompt if neither is given.
  --token TOKEN            The new LM_BEARER_TOKEN value (only used with --rotate-token).
  --rotate-bearer-token    Generate a new MCP_BEARER_TOKEN (invalidates the old one).
  --rebuild-image          Rebuild the shared $IMAGE_TAG image before recreating.
  --json                   On success, print one JSON line to stdout instead of
                           the human-readable summary (for programmatic callers).
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --name) NAME="$2"; shift 2 ;;
    --readonly) NEW_READONLY="$2"; shift 2 ;;
    --port) NEW_PORT="$2"; shift 2 ;;
    --rate-limit-max) NEW_RATE_MAX="$2"; shift 2 ;;
    --rate-limit-window) NEW_RATE_WINDOW="$2"; shift 2 ;;
    --rotate-token) ROTATE_TOKEN="true"; shift ;;
    --token) NEW_TOKEN_FLAG="$2"; shift 2 ;;
    --rotate-bearer-token) ROTATE_BEARER_TOKEN="true"; shift ;;
    --rebuild-image) REBUILD_IMAGE="true"; shift ;;
    --json) JSON_OUTPUT="true"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) log_error "Unknown argument: $1"; usage; exit 1 ;;
  esac
done

if [[ -z "$NAME" ]]; then
  log_error "--name is required."
  usage
  exit 1
fi
require_portal_exists "$NAME"

# Read the current port before saving anything, so a compose file whose port
# cannot be read fails the whole edit instead of leaving it half-applied.
CUR_PORT=""
if [[ -z "$NEW_PORT" ]]; then
  CUR_PORT="$(read_portal_port "$NAME")"
fi

if [[ -z "$NEW_READONLY" && -z "$NEW_PORT" && -z "$NEW_RATE_MAX" && -z "$NEW_RATE_WINDOW" && "$ROTATE_TOKEN" == "false" && "$ROTATE_BEARER_TOKEN" == "false" && "$REBUILD_IMAGE" == "false" ]]; then
  log_error "Nothing to change - pass at least one of --readonly, --port, --rate-limit-max, --rate-limit-window, --rotate-token, --rotate-bearer-token, --rebuild-image."
  exit 1
fi

CHANGED="false"

if [[ -n "$NEW_READONLY" ]]; then
  if [[ "$NEW_READONLY" != "true" && "$NEW_READONLY" != "false" ]]; then
    log_error "--readonly must be \"true\" or \"false\", got: $NEW_READONLY"
    exit 1
  fi
  set_encrypted_env_var "$NAME" "MCP_READ_ONLY" "$NEW_READONLY"
  log_info "MCP_READ_ONLY -> $NEW_READONLY"
  CHANGED="true"
fi

if [[ "$ROTATE_TOKEN" == "true" ]]; then
  NEW_TOKEN="$NEW_TOKEN_FLAG"
  if [[ -z "$NEW_TOKEN" ]]; then
    read -r -s -p "New LM_BEARER_TOKEN for $NAME: " NEW_TOKEN
    echo >&2
  fi
  if [[ -z "$NEW_TOKEN" ]]; then
    log_error "LM_BEARER_TOKEN cannot be empty."
    exit 1
  fi
  set_encrypted_env_var "$NAME" "LM_BEARER_TOKEN" "$NEW_TOKEN"
  log_info "LM_BEARER_TOKEN rotated."
  CHANGED="true"
fi

NEW_MCP_BEARER_TOKEN=""
if [[ "$ROTATE_BEARER_TOKEN" == "true" ]]; then
  NEW_MCP_BEARER_TOKEN="$(gen_token)"
  set_encrypted_env_var "$NAME" "MCP_BEARER_TOKEN" "$NEW_MCP_BEARER_TOKEN"
  log_info "MCP_BEARER_TOKEN rotated - .mcp.json will be updated with the new value below."
  CHANGED="true"
fi

if [[ -n "$NEW_RATE_MAX" || -n "$NEW_RATE_WINDOW" ]]; then
  for v in "$NEW_RATE_MAX" "$NEW_RATE_WINDOW"; do
    if [[ -n "$v" && ! "$v" =~ ^[1-9][0-9]*$ ]]; then
      log_error "Rate limit values must be positive integers, got: $v"
      exit 1
    fi
  done
  if [[ -n "$NEW_RATE_MAX" ]]; then
    set_encrypted_env_var "$NAME" "MCP_RATE_LIMIT_MAX" "$NEW_RATE_MAX"
    log_info "MCP_RATE_LIMIT_MAX -> $NEW_RATE_MAX"
  fi
  if [[ -n "$NEW_RATE_WINDOW" ]]; then
    set_encrypted_env_var "$NAME" "MCP_RATE_LIMIT_WINDOW_SECONDS" "$NEW_RATE_WINDOW"
    log_info "MCP_RATE_LIMIT_WINDOW_SECONDS -> $NEW_RATE_WINDOW"
  fi
  # Regenerate the compose file (keeping the current port) so portals created
  # before these settings existed pick up the new variables.
  if [[ -z "$NEW_PORT" ]]; then
    write_compose_file "$NAME" "$CUR_PORT"
  fi
  CHANGED="true"
fi

if [[ -n "$NEW_PORT" ]]; then
  write_compose_file "$NAME" "$NEW_PORT"
  log_info "Port -> $NEW_PORT"
  CHANGED="true"
fi

if [[ "$REBUILD_IMAGE" == "true" ]]; then
  ensure_image_built "true"
  CHANGED="true"
fi

if [[ "$CHANGED" == "true" ]]; then
  PORT="$(read_portal_port "$NAME")"
  log_info "Recreating portal \"$NAME\" ..."
  compose_up "$NAME"
  HEALTHY="false"
  if wait_for_healthy "$PORT"; then
    HEALTHY="true"
    log_ok "Portal \"$NAME\" is up and healthy at http://localhost:${PORT}/mcp"
  else
    log_warn "Portal \"$NAME\" started but didn't report healthy within 15s. Check: docker logs $(container_name "$NAME")"
  fi

  CURRENT_MCP_BEARER_TOKEN="$(get_encrypted_env_var "$NAME" "MCP_BEARER_TOKEN")"
  MCP_JSON_UPDATED="false"
  if upsert_mcp_json_entry "$NAME" "$PORT" "$CURRENT_MCP_BEARER_TOKEN"; then
    MCP_JSON_UPDATED="true"
    log_ok "Updated \"logicmonitor-${NAME}\" in $MCP_JSON_FILE"
  fi

  if [[ "$JSON_OUTPUT" == "true" ]]; then
    readonly_val="$(get_encrypted_env_var "$NAME" "MCP_READ_ONLY")"
    printf '{"name":"%s","port":%s,"readOnly":%s,"healthy":%s,"url":"http://localhost:%s/mcp","mcpBearerToken":"%s","mcpJsonUpdated":%s}\n' \
      "$NAME" "$PORT" "$readonly_val" "$HEALTHY" "$PORT" "$NEW_MCP_BEARER_TOKEN" "$MCP_JSON_UPDATED"
  elif [[ -n "$NEW_MCP_BEARER_TOKEN" ]]; then
    log_info "New MCP_BEARER_TOKEN (save this - it won't be shown again): $NEW_MCP_BEARER_TOKEN"
  fi
fi
