#!/bin/sh
# Loads credentials (from environment variables) and workflows into n8n's
# encrypted database, then starts the server. Runs on every container start, so
# the files in this repository are the source of truth: edits made in the n8n
# editor must be exported back to n8n/workflows.
set -eu
umask 077

fail() { echo "LendLoop setup: $1" >&2; exit 1; }

# n8n creates its database and encryption key when the server first starts, and
# imports fail until then.
initialized=/home/node/.n8n/.lendloop-initialized
if [ ! -f "$initialized" ]; then
  n8n start > /dev/null 2>&1 &
  server=$!
  tries=0
  until wget -q -O /dev/null http://127.0.0.1:5678/healthz/readiness 2>/dev/null; do
    tries=$((tries + 1))
    [ "$tries" -lt 90 ] || fail "n8n did not become ready"
    sleep 1
  done
  kill "$server"
  wait "$server" || true
  touch "$initialized"
fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

node -e '
const { N8N_WEBHOOK_SECRET, N8N_CALLBACK_SECRET, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_SECURE } = process.env
const hmac = (id, name, hmacSecret) => ({ id, name, type: "crypto", data: { hmacSecret } })
process.stdout.write(JSON.stringify([
  hmac("lendloopWebhook1", "LendLoop webhook secret", N8N_WEBHOOK_SECRET),
  hmac("lendloopCallbk01", "LendLoop callback secret", N8N_CALLBACK_SECRET),
  { id: "lendloopSmtp0001", name: "LendLoop SMTP", type: "smtp", data: {
    host: SMTP_HOST, port: Number(SMTP_PORT), user: SMTP_USER, password: SMTP_PASSWORD,
    secure: SMTP_SECURE === "true", disableStartTls: false } },
]))' > "$work/credentials.json"

mkdir "$work/workflows"
for file in /workflows/*.json; do
  sed "s|http://host.docker.internal:3211|$CONVEX_SITE_URL|g" "$file" > "$work/workflows/$(basename "$file")"
done

n8n import:credentials --input="$work/credentials.json" || fail "credential import failed"
n8n import:workflow --separate --input="$work/workflows" || fail "workflow import failed"
for file in "$work"/workflows/*.json; do
  id=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).id' "$file")
  n8n publish:workflow --id="$id" || fail "could not publish $id"
done
rm -rf "$work"

# The server reads these from its encrypted credentials, not the environment.
unset N8N_WEBHOOK_SECRET N8N_CALLBACK_SECRET SMTP_USER SMTP_PASSWORD
exec n8n start
