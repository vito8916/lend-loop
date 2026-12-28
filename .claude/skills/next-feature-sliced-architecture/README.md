# next-feature-sliced-architecture

Agent Skill for designing, reviewing, creating, and migrating Next.js App Router projects to a feature-based vertical slice architecture.

It also defines a complete authorization model for applications that use RBAC, resource ownership, organizations/workspaces, multi-tenancy, or Supabase RLS.

## What this skill does

It teaches an agent to organize Next.js projects around product features instead of technical layers.

Recommended core structure:

```txt
src/
  app/
  features/
  shared/
  server/
  config/
```

For protected products, it separates authorization into:

```txt
server/auth/                    -> trusted actor/session resolution
server/authorization/           -> roles, permissions, role map, generic guards
features/<feature>/authorization/ -> resource and tenant policies
RLS/database                    -> final data boundary
```

## Where to put it

For a repo-scoped Codex skill:

```txt
.agents/skills/next-feature-sliced-architecture/
  SKILL.md
  references/
  assets/
  examples/
  scripts/
```

For a user-level skill:

```txt
~/.agents/skills/next-feature-sliced-architecture/
```

## How to invoke it

```txt
Use the next-feature-sliced-architecture skill to design the folder structure for this Next.js project.
```

```txt
Use the next-feature-sliced-architecture skill to review this PR and identify architecture and RBAC boundary violations.
```

```txt
Use the next-feature-sliced-architecture skill to create a projects feature with a route, schema, Server Action, server query, and authorization policy.
```

## Scripts

The scripts have no external dependencies.

Create a basic feature:

```bash
node .agents/skills/next-feature-sliced-architecture/scripts/create-feature-slice.mjs projects --route dashboard/projects
```

Create a feature plus reusable RBAC primitives and a feature policy:

```bash
node .agents/skills/next-feature-sliced-architecture/scripts/create-feature-slice.mjs projects --route dashboard/projects --rbac
```

Analyze basic import boundaries:

```bash
node .agents/skills/next-feature-sliced-architecture/scripts/analyze-boundaries.mjs src
```
