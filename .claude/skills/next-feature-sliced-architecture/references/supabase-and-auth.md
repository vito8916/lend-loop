# Supabase, authentication, and authorization

## Recommended structure

```txt
src/server/supabase/
  client.ts
  server.ts
  admin.ts
  middleware.ts

src/server/auth/
  get-current-actor.ts
  require-authentication.ts

src/server/authorization/
  types.ts
  permissions.ts
  role-permissions.ts
  has-permission.ts
  authorize.ts

src/features/<feature>/
  data/
    get-*.ts
    create-*.ts
    update-*.ts
    delete-*.ts
  authorization/
    <resource>.policy.ts
```

## Principles

- Supabase client creation belongs in `server/supabase`.
- Authentication resolves a trusted actor; authorization decides what that actor can do.
- Feature-specific queries belong in the owning feature.
- Feature-specific ownership, tenant, subscription, and resource-state policies belong in the owning feature.
- Auth/session-based data should be treated as private and dynamic.
- Never trust client-provided user IDs, roles, owner IDs, organization IDs, or permission values.
- Keep RLS enabled.
- Use admin/service clients only in narrowly scoped, server-only, preferably audited flows.
- Remember that service-role clients bypass RLS.

## Common read pattern

```txt
Server Component / Route Handler
  -> resolve actor
  -> feature data function scoped to actor/tenant
  -> feature policy when resource context matters
  -> server Supabase client
  -> RLS-protected query
```

## Common mutation pattern

```txt
Server Action
  -> validate input
  -> require actor
  -> load target resource
  -> evaluate feature policy
  -> persist through server Supabase client
  -> rely on RLS as final row boundary
  -> revalidate
```

## Roles and claims

Roles and memberships may come from trusted tables or validated custom claims.

Consider claim freshness. A JWT can remain stale after a role or membership change until it is refreshed. For sensitive operations, use a current database lookup or a session strategy that matches the product's risk.

Do not place the service role in browser code or use it in ordinary user flows to avoid writing RLS policies.

## RLS guidance

- Scope tenant-owned rows with `organization_id`, `workspace_id`, or an equivalent trusted key.
- Express ownership and membership rules in RLS where practical.
- Test policies with users from the same tenant, another tenant, different roles, and unauthenticated requests.
- Application authorization provides business semantics and safe errors; RLS provides database enforcement.
- Neither layer should be assumed to replace the other.

## Cache warning

If a function reads cookies, headers, session, memberships, current actor state, or authenticated Supabase client state, do not treat it as public cacheable data.

Static permission names and static role-permission maps may be module constants. Current-user and resource authorization decisions should remain private/dynamic unless a deliberately keyed private cache strategy exists.
