#!/usr/bin/env bash
# AI-assisted tools generated or optimized code for Portal Manager shell helper tests; human developers reviewed, tested, and validated it for security and reproducibility.
#
# Plain-bash tests for the pure helpers in portal-manager/lib.sh. They use a
# temporary portals directory only: no Docker, no vault key, no .env.enc, no
# .mcp.json. Run with portal-manager/tests/run-in-container.sh (or directly:
# bash portal-manager/tests/lib.test.sh).

set -uo pipefail

# Point the vault key somewhere harmless before lib.sh is sourced; the tests
# never call a function that reads it.
export PORTAL_VAULT_KEY_FILE="/nonexistent/vault.key"

# shellcheck source=../lib.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/lib.sh"
set +e  # lib.sh turns on set -e; the tests assert on exit codes themselves.

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
PORTALS_DIR="$TMP/portals"
mkdir -p "$PORTALS_DIR"

PASS=0
FAIL=0
pass() { PASS=$((PASS + 1)); }
fail() { FAIL=$((FAIL + 1)); echo "FAIL: $1" >&2; }
assert_eq() { # expected actual description
  if [[ "$1" == "$2" ]]; then pass; else fail "$3 (expected '$1', got '$2')"; fi
}
assert_rc() { # expected_rc actual_rc description
  if [[ "$1" == "$2" ]]; then pass; else fail "$3 (expected exit $1, got $2)"; fi
}

new_portal() { mkdir -p "$PORTALS_DIR/$1"; }

# --- compose_port ---------------------------------------------------------
f="$TMP/legacy.yml"
printf 'ports:\n  - "3001:3000"\n' > "$f"
out="$(compose_port "$f")"; rc=$?
assert_eq 3001 "$out" "compose_port reads the legacy PORT:3000 form"
assert_rc 0 "$rc" "compose_port legacy form returns 0"

f="$TMP/loopback.yml"
printf 'ports:\n  - "127.0.0.1:3002:3000"\n' > "$f"
out="$(compose_port "$f")"; rc=$?
assert_eq 3002 "$out" "compose_port reads the 127.0.0.1:PORT:3000 form"
assert_rc 0 "$rc" "compose_port loopback form returns 0"

f="$TMP/none.yml"
printf 'ports:\n  - "8080:80"\n' > "$f"
out="$(compose_port "$f")"; rc=$?
assert_eq "" "$out" "compose_port prints nothing when there is no match"
assert_rc 1 "$rc" "compose_port returns 1 when there is no match"

out="$(compose_port "$TMP/missing.yml")"; rc=$?
assert_eq "" "$out" "compose_port prints nothing for a missing file"
assert_rc 1 "$rc" "compose_port returns 1 for a missing file"

# --- read_portal_port: names the file when it cannot read the port --------
new_portal bad
printf 'ports:\n  - "8080:80"\n' > "$(compose_file bad)"
err="$(read_portal_port bad 2>&1 >/dev/null)"; rc=$?
assert_rc 1 "$rc" "read_portal_port fails on an unreadable port"
[[ "$err" == *"$(compose_file bad)"* ]] && pass || fail "read_portal_port error names the compose file"

# --- write_compose_file ---------------------------------------------------
new_portal alpha
write_compose_file alpha 3105
cf="$(compose_file alpha)"
grep -qF '      - "127.0.0.1:3105:3000"' "$cf" && pass || fail "write_compose_file publishes on 127.0.0.1"
grep -qE '^\s*- "[0-9]+:3000"' "$cf" && fail "write_compose_file must not write the all-interfaces form" || pass
grep -qF 'name: logicmonitor-alpha' "$cf" && pass || fail "write_compose_file sets the project name"
grep -qF 'container_name: logicmonitor-mcp-alpha' "$cf" && pass || fail "write_compose_file sets the container name"
grep -qF "image: $IMAGE_TAG" "$cf" && pass || fail "write_compose_file sets the image"
grep -qF 'LM_BEARER_TOKEN: ${LM_BEARER_TOKEN}' "$cf" && pass || fail "write_compose_file leaves secrets as variables"
out="$(compose_port "$cf")"
assert_eq 3105 "$out" "compose_port round-trips write_compose_file output"

# --- migrate_compose_to_loopback ------------------------------------------
new_portal legacy
write_compose_file legacy 3201
sed -i -E 's/"127\.0\.0\.1:3201:3000"/"3201:3000"/' "$(compose_file legacy)"
msg="$(migrate_compose_to_loopback legacy 2>&1)"
grep -qF '      - "127.0.0.1:3201:3000"' "$(compose_file legacy)" && pass || fail "migrate rewrites a legacy mapping to loopback"
[[ "$msg" == *"127.0.0.1 only"* ]] && pass || fail "migrate announces the rewrite"
before="$(cat "$(compose_file legacy)")"
msg="$(migrate_compose_to_loopback legacy 2>&1)"
assert_eq "" "$msg" "second migrate run is silent"
assert_eq "$before" "$(cat "$(compose_file legacy)")" "second migrate run leaves the file unchanged"

new_portal modern
write_compose_file modern 3202
before="$(cat "$(compose_file modern)")"
msg="$(migrate_compose_to_loopback modern 2>&1)"
assert_eq "" "$msg" "migrate is silent for an already-loopback file"
assert_eq "$before" "$(cat "$(compose_file modern)")" "migrate leaves an already-loopback file untouched"

echo "$PASS passed, $FAIL failed"
[[ "$FAIL" -eq 0 ]]
