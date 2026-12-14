#!/usr/bin/env bash
# AI-assisted tools generated or optimized code for restarting LogicMonitor MCP portal containers in parallel; human developers reviewed, tested, and validated it for security and reproducibility.
# Recreate several portal containers at once so they pick up the current image.
# With no names, every portal whose container is running is recreated; stopped
# portals stay stopped. With names, exactly those portals are recreated.
# Each portal is started by start-portal.sh (in parallel), then the list is shown.
#
#   ./restart-running-portals.sh
#   ./restart-running-portals.sh amsobservability haservicestest
#   ./restart-running-portals.sh --name amsobservability --name cov

set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=./lib.sh
source "$SCRIPT_DIR/lib.sh"

NAMES=()

usage() {
  cat <<EOF2
Usage: $0 [NAME ...] [--name NAME ...]

  NAME, --name NAME   Portal to recreate (repeatable). With none given, every
                      running portal is recreated and stopped ones are left alone.
EOF2
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --name) [[ $# -ge 2 ]] || { log_error "--name needs a value."; exit 1; }; NAMES+=("$2"); shift 2 ;;
    -h|--help) usage; exit 0 ;;
    -*) log_error "Unknown argument: $1"; usage; exit 1 ;;
    *) NAMES+=("$1"); shift ;;
  esac
done

if [[ "${#NAMES[@]}" -eq 0 ]]; then
  for dir in "$PORTALS_DIR"/*/; do
    [[ -d "$dir" ]] || continue
    name="$(basename "$dir")"
    [[ -f "$(compose_file "$name")" && -f "$(enc_file "$name")" ]] || continue
    if [[ "$(docker inspect -f '{{.State.Running}}' "$(container_name "$name")" 2>/dev/null || echo false)" == "true" ]]; then
      NAMES+=("$name")
    fi
  done
fi

if [[ "${#NAMES[@]}" -eq 0 ]]; then
  log_info "No running portals to restart."
  exit 0
fi

for name in "${NAMES[@]}"; do
  validate_name "$name"
  require_portal_exists "$name"
done

# Build the image once if it is missing, so the parallel starts do not each try to.
ensure_image_built "false"

LOG_DIR="$(mktemp -d)"
trap 'rm -rf "$LOG_DIR"' EXIT

log_info "Recreating ${#NAMES[@]} portal(s) in parallel: ${NAMES[*]}"
declare -A PIDS=()
for name in "${NAMES[@]}"; do
  "$SCRIPT_DIR/start-portal.sh" --name "$name" > "$LOG_DIR/$name.log" 2>&1 &
  PIDS[$name]=$!
done

FAILED=()
for name in "${NAMES[@]}"; do
  if wait "${PIDS[$name]}"; then
    if grep -q "didn't report healthy" "$LOG_DIR/$name.log"; then
      log_warn "$name recreated but did not report healthy within 15s; check: docker logs $(container_name "$name")"
    else
      log_ok "$name recreated"
    fi
  else
    FAILED+=("$name")
    log_error "$name failed. Last lines of its output:"
    tail -n 8 "$LOG_DIR/$name.log" >&2
  fi
done

echo
"$SCRIPT_DIR/list-portals.sh"

if [[ "${#FAILED[@]}" -gt 0 ]]; then
  log_error "Failed: ${FAILED[*]}"
  exit 1
fi
