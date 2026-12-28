// Creates .env.n8n with random secrets (once) and copies the values that
// Convex needs to the current Convex deployment. Safe to run again.
import { spawnSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"

const FILE = ".env.n8n"
const secret = () => randomBytes(32).toString("hex")

if (!existsSync(FILE)) {
  writeFileSync(
    FILE,
    [
      `N8N_ENCRYPTION_KEY=${secret()}`,
      `N8N_WEBHOOK_SECRET=${secret()}`,
      `N8N_CALLBACK_SECRET=${secret()}`,
      "N8N_WEBHOOK_URL=http://127.0.0.1:5678/webhook/lendloop-loan-status",
      "CONVEX_SITE_URL=http://host.docker.internal:3211",
      "",
    ].join("\n"),
    { mode: 0o600 }
  )
  console.log(`Created ${FILE}`)
}

const env = Object.fromEntries(
  readFileSync(FILE, "utf8")
    .split("\n")
    .filter((line) => line.includes("=") && !line.startsWith("#"))
    .map((line) => [
      line.slice(0, line.indexOf("=")),
      line.slice(line.indexOf("=") + 1),
    ])
)

for (const name of [
  "N8N_WEBHOOK_URL",
  "N8N_WEBHOOK_SECRET",
  "N8N_CALLBACK_SECRET",
]) {
  // The value goes through stdin so it never shows up in the process list.
  const { status } = spawnSync("pnpm", ["exec", "convex", "env", "set", name], {
    input: env[name],
    stdio: ["pipe", "inherit", "inherit"],
  })
  if (status !== 0) process.exit(status ?? 1)
}
