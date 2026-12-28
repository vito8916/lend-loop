# Migration checklist

Use this when refactoring an existing Next.js project to feature-based vertical slicing.

## 1. Inventory

- List current routes.
- List current top-level folders.
- Identify business entities and user flows.
- Identify shared UI primitives.
- Identify backend clients and infrastructure code.
- Identify authentication providers and session resolution.
- Find direct role checks, admin-only routes, hidden controls, middleware gates, ownership checks, tenant keys, and service-role/admin-client usage.
- Inventory Supabase RLS policies or equivalent database constraints.

## 2. Feature map

Create a feature map such as:

```txt
auth          -> sign in, sign up, session, actor resolution
projects      -> project CRUD, project list, limits, project policies
billing       -> pricing, subscriptions, checkout, webhooks, billing permissions
settings      -> account settings, preferences
users         -> admin user management and role changes
```

## 3. Authorization map

Before moving protected code, document:

```txt
roles                  -> admin, manager, member
permissions            -> projects:update, users:manage, billing:read
membership/tenant keys -> organization_id, workspace_id
resource rules         -> owner, assigned team, status, subscription
entry points           -> Server Actions, Route Handlers, Server Components, jobs
RLS constraints        -> row-level tenant/ownership boundaries
```

Identify mismatches between UI restrictions and actual server/database enforcement.

## 4. Move code

Move code in this order:

1. Feature-specific UI to `features/<feature>/components`.
2. Feature-specific schemas to `features/<feature>/schemas`.
3. Mutations to `features/<feature>/actions`.
4. Feature reads/writes to `features/<feature>/data`.
5. Domain rules to `features/<feature>/lib`.
6. Resource policies to `features/<feature>/authorization` when substantial.
7. Feature types to `features/<feature>/types`.
8. Generic UI/utilities to `shared` only if truly reusable.
9. Backend clients to `server`.
10. Actor/session resolution to `server/auth`.
11. Roles, permission vocabulary, role mappings, and generic guards to `server/authorization`.

## 5. Replace scattered role checks

Convert repeated checks such as:

```ts
user.role === 'admin'
```

into:

```txt
central role-permission mapping
  + feature-owned resource policy
```

Do not mechanically replace every role comparison. First understand whether the decision is a broad permission or an intentional contextual exception.

## 6. Thin routes

Each `page.tsx` should primarily compose feature components and route-level layout.

Route groups and layouts may provide coarse access gating, but every protected server read and mutation must still authorize independently.

## 7. Fix boundaries

Check imports:

- No `shared -> features`.
- No low-level `server infrastructure -> feature UI/business code`.
- No Client Component imports of server-only code.
- No broad barrels hiding server/client boundaries.
- No global authorization module importing feature components.
- Feature policies may depend on global authorization primitives and their own feature types.

## 8. Harden protected entry points

For every protected Server Action and Route Handler:

1. Validate input.
2. Resolve a trusted actor.
3. Load the resource.
4. Evaluate permission/policy.
5. Mutate or return data.
6. Audit sensitive actions when required.
7. Revalidate intentionally.

Remove trust in client-provided roles, user IDs, tenant IDs, owner IDs, prices, and permission fields.

## 9. Align database enforcement

When using Supabase:

- Keep RLS enabled.
- Align tenant/ownership policies with the application policy model.
- Restrict service-role/admin clients.
- Consider stale claims after role changes.
- Add RLS tests for same-tenant, cross-tenant, role, and anonymous cases.

## 10. Validate

Run available commands:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Use the package manager already present in the repo.

Also run authorization-specific tests:

```txt
role-permission matrix
feature policies
unauthorized Server Actions/Route Handlers
RLS policies
```

## 11. Report

Summarize:

- What moved.
- What boundaries were fixed.
- What roles, permissions, and policies were introduced.
- Which UI-only checks were replaced with server enforcement.
- RLS/service-role risks found.
- What remains as architecture or authorization debt.
- Which tests/build steps passed or failed.
