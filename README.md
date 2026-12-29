# LendLoop

Borrow what you need. Lend what you don’t.

A neighborhood tool-lending board. Neighbors list tools and request to borrow
them, and n8n sends the notifications and overdue reminders.

Next.js (App Router), Clerk, Convex, n8n, TypeScript, shadcn/ui.

| Public page                                                                      | Tools                                                                   |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| ![Public page with tool names and categories only](docs/screenshots/landing.jpg) | ![Tools with their owners and availability](docs/screenshots/tools.jpg) |

| Incoming requests                                                                   | Admin                                                         |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| ![Incoming requests with their notification history](docs/screenshots/incoming.jpg) | ![Admin loans table with filters](docs/screenshots/admin.jpg) |

## Local setup

You need Node 22+, pnpm, Docker, and a free Clerk account.

1. **Install:** `pnpm install`
2. **Clerk:** create an application, then activate the
   [Convex integration](https://dashboard.clerk.com/apps/setup/convex) and note
   the Frontend API URL. Copy `.env.example` to `.env.local` and fill in both
   keys.

   Then open [Sessions](https://dashboard.clerk.com/~/sessions), and add these
   claims under **Customize session token**. Convex needs them for names,
   notifications and profile photos, and Clerk doesn't send them by default:

   ```json
   {
     "email": "{{user.primary_email_address}}",
     "name": "{{user.full_name}}",
     "picture": "{{user.image_url}}"
   }
   ```

3. **Convex:** run a local deployment, so that it can reach n8n on your machine:

   ```sh
   pnpm convex:dev   # choose a local deployment, and keep it running
   ```

   The first run stops and asks for the Clerk URL. Set it, then run
   `pnpm convex:dev` again:

   ```sh
   pnpm convex env set CLERK_JWT_ISSUER_DOMAIN https://<your-app>.clerk.accounts.dev
   ```

4. **n8n and Mailpit**, in a second terminal:

   ```sh
   pnpm setup:n8n    # generates secrets and shares them with Convex
   pnpm n8n:up       # imports and publishes the workflows
   ```

5. **App:** `pnpm dev`, then open http://localhost:3000 and sign in.

| What        | Where                                                   |
| ----------- | ------------------------------------------------------- |
| App         | http://localhost:3000                                   |
| Sent emails | http://localhost:8025 (Mailpit, nothing is really sent) |
| n8n editor  | http://localhost:5678 (create a local owner account)    |

On Linux, containers reach the host through the Docker bridge, so Convex's port
3211 must be reachable from there.

### Try it

```sh
# Become an admin (after signing in once)
pnpm convex run users:setRole '{"email":"you@example.com","role":"admin"}'

# Add demo neighbors and tools, and give yourself an overdue loan
pnpm convex run seed:demo '{"email":"you@example.com"}'
```

Open **LendLoop: overdue reminders** in n8n and execute it. The reminder arrives
in Mailpit, and "Reminder sent just now" appears on the loan. Execute it again:
no second reminder is sent that day.

To see a failure, run `docker compose --env-file .env.n8n stop mailpit` and
request a tool. It appears under **Admin > Failures**.

### Checks

`pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`

## Environment variables

| Variable                                                                     | Lives in                  | Purpose                            |
| ---------------------------------------------------------------------------- | ------------------------- | ---------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`                      | `.env.local`              | Clerk                              |
| `CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_CONVEX_SITE_URL` | `.env.local`              | Written by the Convex CLI          |
| `CLERK_JWT_ISSUER_DOMAIN`                                                    | Convex                    | Which Clerk instance to trust      |
| `N8N_WEBHOOK_URL`                                                            | Convex                    | Where Convex sends events          |
| `N8N_WEBHOOK_SECRET`                                                         | Convex and n8n credential | Signs Convex → n8n                 |
| `N8N_CALLBACK_SECRET`                                                        | Convex and n8n credential | Signs n8n → Convex                 |
| `N8N_ENCRYPTION_KEY`                                                         | n8n                       | Encrypts n8n's credentials at rest |
| `CONVEX_SITE_URL`                                                            | n8n                       | Where n8n reaches Convex           |
| `SMTP_*`                                                                     | n8n credential            | Mail server, Mailpit by default    |

`.env.n8n` holds the n8n values. No `.env` file is committed except the example.

## Architecture

```
Browser ── Clerk session ──> Convex queries and mutations
                                  │ same transaction
                                  ├── loan change
                                  └── automationEvents (outbox)
                                          │ signed webhook, with retries
                                          ▼
                             n8n: loan notification ──> email
                                          │ signed write-back
                                          ▼
                             Convex HTTP endpoints ──> activity on the loan
                                          ▲
      n8n: overdue reminders (daily) ─────┤ signed fetch and write-back
      n8n: workflow errors ───────────────┘ signed failure report
```

```
app/            Routes only
features/       UI by business area: members, tools, loans, admin
components/     Generic UI
convex/         Schema, functions, HTTP endpoints and tests
  lib/          Access control, dates, signing, loan state machine
n8n/            Workflow JSON, and the entrypoint that imports it
```

**Loan rules.** `requested → approved → returned`, with `declined` and
`cancelled` as exits. All transitions go through `convex/lib/loanStatus.ts`.
Convex mutations are serializable transactions, so two approvals for overlapping
dates can't both succeed. An overdue tool stays unavailable until its lender
marks it returned. Until an approved loan starts, either side can cancel it, and
it can't be marked returned. Dates are UTC calendar days.

**Rendering.** Cache Components and Partial Prefetching are on, so every page is a
static shell that Next.js can prefetch, and moving between pages doesn't wait for
the server. Data then loads in the browser through Convex subscriptions. I don't
use `"use cache"`: the data is live and mostly private to a member, so a cached
copy would be stale or risky. The only `<Suspense>` boundary is on **Tools**,
which reads its category from the URL.

**Reliability.**

- The notification is saved in the same transaction as the loan change (an
  outbox), so n8n being down delays it but doesn't lose it. Delivery is tried 5
  times with increasing delays.
- Every event has a deterministic key: `loan:<id>:<status>` or
  `overdue:<id>:<date>`. Repeated write-backs update the same record, and `sent`
  is final. Loans already reminded today are not returned to n8n again.
- n8n retries emails and write-backs 3 times. If an email still fails, the
  failure is written back, the run is marked as failed, and the error workflow
  reports it. Admins see both under **Failures**.
- Email itself is at-least-once: if n8n sends an email and every write-back
  attempt then fails, the next run can send it again. I preferred a rare
  duplicate to a reminder that silently never arrives.

## Security decisions

- **Access control is in Convex.** Every function resolves the user from the
  verified token and never accepts a user id as proof of identity. Hidden
  buttons and `proxy.ts` redirects are conveniences.
- **Admin is narrow.** Admins can remove listings, view loans and trust lenders.
  They can't approve or return other people's loans. Roles can only be granted
  through the Convex CLI or dashboard.
- **No probing.** "Doesn't exist" and "isn't yours" give the same answer.
- **Signed in both directions** with HMAC-SHA256 and a separate secret for each,
  so leaking one doesn't allow forging the other. Signatures include a timestamp
  and expire after 5 minutes. Requests to Convex also sign the method and path,
  so they can't be replayed against another endpoint.
- **Secrets** live in environment variables and n8n's encrypted credentials. The
  workflow JSON only refers to credentials by id. Workflow expressions can't read
  environment variables, and the entrypoint removes the signing secrets from the
  server's environment.

## Data minimization

- The public query returns a name and a category. It has no ids or owner fields.
- Photos are only shown to signed-in neighbors. The browser redraws each one
  before uploading it, which removes metadata such as GPS coordinates. Convex
  accepts only JPEGs up to 2 MB, and deletes photos with their listing. Photo
  links are unguessable, but anyone who is given one can open it.
- Neighbors see each other's names, never email addresses. Booked dates are
  shown without saying who booked them.
- Profile photos come from Clerk and are only returned to signed-in neighbors.
  Convex stores the link, not the image.
- n8n receives only the recipient's name and email, the tool name, the dates and
  the status, and it deletes executions after 72 hours.
- Email addresses are stripped from error messages before they are stored.
- Deleted listings are hidden rather than erased, because loan history refers to
  them.

## What I would change for production

- **Hosting:** deploy the app and Convex to the cloud, and n8n behind HTTPS with
  Postgres, queue mode, external task runners, and an editor that isn't public.
- **Email:** a real provider with a verified domain, bounce handling and
  notification preferences.
- **Exactly-once email:** pass the event key to the provider as its idempotency
  key, which closes the gap described above.
- **Monitoring:** alert on failures and on a daily run that never started,
  instead of relying on an admin opening a page. Add a retry button.
- **Accounts:** sync Clerk deletions through webhooks, define retention periods,
  and support data export and erasure.
- **Abuse:** rate limits on listings and requests, and an audit log of admin
  actions.
- **Scale and time:** paginate lists (they stop at 200 items today) and use the
  neighborhood's time zone instead of UTC. Search, filters and sorting in the
  admin tables run in the browser, so they only cover the rows that were loaded.
  With more data I would move them into indexed Convex queries.
- **Photos:** re-encode them on the server too. The browser removes GPS and other
  metadata before uploading, but someone who bypasses the app can still upload a
  JPEG that contains their own.
- **Secrets:** keep them in a secret manager and support two valid keys during
  rotation.
