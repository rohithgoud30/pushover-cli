#!/usr/bin/env bash
#
# send.sh — post a single notification to the Pushover API.
#
# Requires PUSHOVER_TOKEN and PUSHOVER_USER in the environment. No Node,
# TypeScript, pnpm, or Doppler CLI required at run time — just curl.
#
# Usage:
#   send.sh -m "message" [-t title] [-p priority] [-s sound] [-d device] [-u url]
#
# Exit codes:
#   0  success
#   1  missing credentials, missing required arg, or API rejected the request
#   2  invalid flag

set -euo pipefail

usage() {
  cat <<'EOF'
Usage: send.sh -m "message" [options]

Required:
  -m <text>    Message body (<=1024 chars)

Optional:
  -t <text>    Title (<=250 chars)
  -p <n>       Priority: -2, -1, 0 (default), 1, 2
  -s <name>    Sound name (pushover, bike, cosmic, magic, none, ...)
  -d <name>    Specific device name (default: all active devices)
  -u <url>     Supplementary URL (<=512 chars)
  -h           Show this help

Env:
  PUSHOVER_TOKEN   Pushover application token (required)
  PUSHOVER_USER    Pushover user key (required)
EOF
}

message=""
title=""
priority="0"
sound=""
device=""
url=""

while getopts "m:t:p:s:d:u:h" opt; do
  case "$opt" in
    m) message="$OPTARG" ;;
    t) title="$OPTARG" ;;
    p) priority="$OPTARG" ;;
    s) sound="$OPTARG" ;;
    d) device="$OPTARG" ;;
    u) url="$OPTARG" ;;
    h) usage; exit 0 ;;
    *) usage >&2; exit 2 ;;
  esac
done

if [[ -z "${PUSHOVER_TOKEN:-}" || -z "${PUSHOVER_USER:-}" ]]; then
  echo "error: PUSHOVER_TOKEN and PUSHOVER_USER must be set in the environment (e.g. via \`doppler run --\`)" >&2
  exit 1
fi

if [[ -z "$message" ]]; then
  echo "error: -m <message> is required" >&2
  usage >&2
  exit 1
fi

case "$priority" in
  -2|-1|0|1|2) ;;
  *)
    echo "error: priority must be one of -2, -1, 0, 1, 2 (got: $priority)" >&2
    exit 1
    ;;
esac

# --form-string keeps values as literal text (no @file interpretation),
# which matters for messages that could start with "@" or "<".
args=(
  --silent --show-error --fail-with-body
  --form-string "token=$PUSHOVER_TOKEN"
  --form-string "user=$PUSHOVER_USER"
  --form-string "message=$message"
)

[[ -n "$title" ]]  && args+=(--form-string "title=$title")
[[ -n "$sound" ]]  && args+=(--form-string "sound=$sound")
[[ -n "$device" ]] && args+=(--form-string "device=$device")
[[ -n "$url" ]]    && args+=(--form-string "url=$url")

if [[ "$priority" != "0" ]]; then
  args+=(--form-string "priority=$priority")
  # Emergency priority must include retry interval + expiry or Pushover rejects it.
  if [[ "$priority" == "2" ]]; then
    args+=(--form-string "retry=30" --form-string "expire=3600")
  fi
fi

curl "${args[@]}" https://api.pushover.net/1/messages.json
echo
