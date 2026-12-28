# Architecture review checklist

## Structure

- [ ] `app/` is mostly routing and composition.
- [ ] Business capabilities live in `features/`.
- [ ] `shared/` is generic and feature-agnostic.
- [ ] `server/` contains infrastructure and app-wide auth primitives, not feature business rules.
- [ ] `config/` contains app-wide config only.
- [ ] Complex resource policies live inside the owning feature.

## Boundaries

- [ ] No imports from `features/` inside `shared/`.
- [ ] No feature business imports inside low-level server infrastructure.
- [ ] No server-only imports inside Client Components.
- [ ] Feature-to-feature imports are justified and narrow.
- [ ] Authorization primitives do not depend on feature UI or route code.

## Next.js

- [ ] Server Components are the default.
- [ ] Client Components are small and intentional.
- [ ] Server Actions validate input and authorize access.
- [ ] Route Handlers authorize protected reads and writes.
- [ ] Route groups are used for layout/access organization, not as feature folders.
- [ ] Middleware/layout checks are not the sole authorization boundary.

## RBAC and policies

- [ ] Authentication and authorization are separate concerns.
- [ ] Actors, roles, memberships, and tenant IDs come from trusted server-side data.
- [ ] Permission names use business language such as `projects:update`.
- [ ] Role-permission mappings are centralized.
- [ ] Deny-by-default behavior is explicit.
- [ ] Feature policies enforce tenant, ownership, subscription, and resource-state rules.
- [ ] Direct role checks are limited to centralized mappings or intentional feature-policy exceptions.
- [ ] UI visibility checks are repeated at the server boundary.
- [ ] Unauthorized responses do not leak cross-tenant resource existence or data.
- [ ] Sensitive operations have audit logging when the product requires it.

## Supabase/RLS

- [ ] Authenticated reads are treated as dynamic/private.
- [ ] RLS is enabled for user-facing protected tables.
- [ ] Tenant and ownership assumptions are represented in RLS where applicable.
- [ ] Admin/service-role clients are narrowly scoped and server-only.
- [ ] Client-provided user/tenant/role values are not trusted.
- [ ] Role/claim freshness has been considered.
- [ ] RLS policies have positive and negative tests.

## Caching

- [ ] Public cacheable data is separated from private data.
- [ ] Mutations revalidate only what they need.
- [ ] Session/cookie-dependent functions are not publicly cached.
- [ ] Actor permissions, memberships, and resource policy results are not publicly cached.

## Quality

- [ ] Role-permission matrix tests cover each role.
- [ ] Feature policy tests cover same-tenant, cross-tenant, ownership, and negative cases.
- [ ] Server Action/Route Handler integration tests cover unauthorized calls.
- [ ] Feature rules have tests.
- [ ] Schemas have tests for edge cases.
- [ ] Build/typecheck/lint pass.
