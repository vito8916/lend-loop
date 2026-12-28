# RBAC and authorization

Use this reference whenever a Next.js application has roles, permissions, organizations, teams, ownership rules, administrative areas, or protected mutations.

## Core distinction

Authentication and authorization are different concerns:

```txt
authentication -> who is making the request?
authorization  -> what is that actor allowed to do?
```

Do not treat a valid session as permission to perform an operation.

## Recommended model

Use RBAC for broad capabilities and feature policies for contextual rules.

```txt
role -> grants permissions
permission -> names an allowed capability
policy -> evaluates permission plus resource context
RLS/database constraint -> final data boundary
```

RBAC answers questions such as:

```txt
Can a manager create a project?
Can an administrator manage users?
```

A resource policy answers questions such as:

```txt
Can this manager update this project in this organization?
Can this member view a project they own?
```

Pure RBAC is often insufficient for multi-tenant and ownership-sensitive applications. Combine it with resource attributes when required.

## Recommended structure

```txt
src/
  server/
    auth/
      get-current-actor.ts
      require-authentication.ts
    authorization/
      authorization-error.ts
      authorize.ts
      has-permission.ts
      permissions.ts
      role-permissions.ts
      types.ts
      index.ts

  features/
    projects/
      authorization/
        project.policy.ts
        project.policy.test.ts
      actions/
        update-project.ts
      data/
        get-project-by-id.ts
```

Responsibilities:

- `server/auth/` resolves the trusted authenticated actor.
- `server/authorization/` provides app-wide roles, permission vocabulary, role mappings, errors, and generic authorization primitives.
- `features/<feature>/authorization/` owns resource-specific and contextual policies.
- Database RLS or constraints enforce the final data boundary.

For a small application, a feature policy may live in `lib/<feature>-permissions.ts`. Create `authorization/` when the feature has multiple protected operations or contextual rules.

## Actor model

Use an actor object resolved on the server. Do not pass an arbitrary user or role from the client.

```ts
export type Role = 'admin' | 'manager' | 'member'

export type AuthorizationActor = {
  id: string
  role: Role
  organizationId: string | null
}
```

Add fields only when policies truly need them. Examples include team IDs, account status, or trusted claims.

## Permission vocabulary

Prefer capability names over scattered direct role comparisons:

```ts
export const permissions = [
  'projects:create',
  'projects:read',
  'projects:update',
  'projects:delete',
  'users:manage',
  'billing:read',
  'billing:manage',
] as const

export type Permission = (typeof permissions)[number]
```

Permission names should use business language and a predictable `<resource>:<action>` convention.

Avoid using UI concepts as permissions:

```txt
bad: sidebar:show-admin-link
good: users:manage
```

The UI can derive visibility from business permissions.

## Role-permission mapping

Keep the app-wide matrix in one trusted server-only module:

```ts
import 'server-only'

import type { Permission, Role } from './types'

export const rolePermissions = {
  admin: [
    'projects:create',
    'projects:read',
    'projects:update',
    'projects:delete',
    'users:manage',
    'billing:read',
    'billing:manage',
  ],
  manager: [
    'projects:create',
    'projects:read',
    'projects:update',
    'billing:read',
  ],
  member: ['projects:read'],
} as const satisfies Record<Role, readonly Permission[]>
```

Rules:

- Deny by default.
- Do not assign a permission implicitly because a role name sounds powerful.
- Review role changes as security-sensitive changes.
- Avoid duplicating role matrices inside features.
- Avoid `if (role === 'admin')` throughout the codebase. Centralize broad capability decisions.

## Generic permission check

```ts
import 'server-only'

import { rolePermissions } from './role-permissions'
import type { AuthorizationActor, Permission } from './types'

export function hasPermission(
  actor: AuthorizationActor,
  permission: Permission,
): boolean {
  return rolePermissions[actor.role].includes(permission)
}
```

Use a throwing guard at trust boundaries:

```ts
import 'server-only'

import { AuthorizationError } from './authorization-error'
import { hasPermission } from './has-permission'
import type { AuthorizationActor, Permission } from './types'

export function authorize(
  actor: AuthorizationActor,
  permission: Permission,
): void {
  if (!hasPermission(actor, permission)) {
    throw new AuthorizationError(permission)
  }
}
```

A boolean check is useful for UI composition. A throwing guard is useful in Server Actions, route handlers, and protected server use cases.

## Feature policy

Contextual authorization belongs to the feature that owns the resource:

```ts
import 'server-only'

import { hasPermission } from '@/server/authorization'
import type { AuthorizationActor } from '@/server/authorization'
import type { Project } from '../types/project.types'

export function canUpdateProject(
  actor: AuthorizationActor,
  project: Project,
): boolean {
  if (!hasPermission(actor, 'projects:update')) return false

  if (actor.role === 'admin') return true

  return (
    actor.organizationId !== null &&
    actor.organizationId === project.organizationId
  )
}
```

Role checks inside a policy are acceptable when they represent an intentional exception after the broad permission check. Do not scatter them across components and actions.

A policy may consider:

- tenant or organization membership
- resource ownership
- resource state
- subscription or account status
- assigned team
- immutable or locked records

Do not put database queries inside pure policy functions. Load the resource first, then evaluate the policy. This makes policies easier to test.

## Enforcement points

Authorization is required at every server-side entry point that exposes protected data or behavior:

```txt
Server Component/read model -> authorize before returning sensitive data
Server Action                -> authenticate, load resource, authorize, mutate
Route Handler/API            -> authenticate, authorize, respond
background job               -> establish trusted actor/system context
webhook                      -> verify provider authenticity and use a system policy
RLS/database                 -> enforce tenant/ownership boundaries
```

Client-side checks are only for user experience:

```txt
hide button / disable action -> useful UX
server authorization         -> actual security
```

Never rely on middleware, route groups, hidden controls, or client redirects as the only protection. Middleware can perform coarse route gating, but the operation must still authorize on the server.

## Server Action order

Use this order consistently:

```txt
1. parse and validate input
2. resolve authenticated actor
3. load the target resource using trusted identifiers
4. authorize the requested operation
5. perform the mutation
6. write audit data when required
7. revalidate affected paths/tags
8. return a safe result
```

Example:

```ts
'use server'

import { revalidateTag } from 'next/cache'
import { requireActor } from '@/server/auth/require-authentication'
import { updateProjectSchema } from '../schemas/project.schema'
import { getProjectById } from '../data/get-project-by-id'
import { persistProjectUpdate } from '../data/update-project'
import { canUpdateProject } from '../authorization/project.policy'

export async function updateProject(input: unknown) {
  const parsed = updateProjectSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Invalid input' }
  }

  const actor = await requireActor()
  const project = await getProjectById(parsed.data.id)

  if (!project || !canUpdateProject(actor, project)) {
    return { ok: false, error: 'Project not found or unavailable' }
  }

  await persistProjectUpdate(project.id, parsed.data)
  revalidateTag(`project:${project.id}`)

  return { ok: true }
}
```

For sensitive resources, returning a not-found-style response can avoid revealing whether another tenant's resource exists.

## Server Components and UI

Server Components can calculate capabilities for composition:

```tsx
const actor = await requireActor()
const canCreate = hasPermission(actor, 'projects:create')

return <ProjectsPageView canCreate={canCreate} />
```

Pass only the minimum booleans or safe data needed by Client Components. Do not expose the entire role-permission matrix or trusted claims to the browser unless the UX requires it.

Even when a Client Component receives `canDelete={true}`, the Server Action must authorize again.

## Route groups and layouts

A route group such as `(admin)` is an organizational and layout boundary, not a complete authorization mechanism.

An admin layout may reject actors without `users:manage`, but every protected read and mutation below it must still enforce its own permission or policy.

## Multi-tenancy

Every tenant-owned resource should carry a trusted tenant key such as `organization_id` or `workspace_id`.

Policies and queries should enforce tenant scope:

```txt
actor.organizationId === resource.organizationId
```

Prefer tenant-scoped data functions:

```ts
getProjectForOrganization(projectId, actor.organizationId)
```

This reduces accidental cross-tenant reads, but it does not replace explicit policy checks for mutations and exceptional roles.

Never trust `organizationId`, `ownerId`, `role`, or permission values received from form data, query parameters, request bodies, or Client Components.

## Supabase RLS

Use application authorization and RLS together:

```txt
Next.js authorization -> business decision and useful error handling
Supabase RLS           -> database-enforced row boundary
```

Recommendations:

- Keep RLS enabled for user-facing tables.
- Express tenant and ownership constraints in policies.
- Store membership/role data in trusted tables or validated custom claims.
- Remember that JWT claims can be stale after a role change; choose a refresh or database lookup strategy appropriate to the risk.
- Service-role/admin clients bypass RLS. Restrict them to narrow, audited server-only workflows.
- Do not use an admin client in ordinary user actions merely to make authorization easier.
- Test RLS independently from application policy tests.

## Caching

Authorization decisions involving an actor, session, membership, tenant, or resource must not be placed in a public shared cache.

Safe to keep as module constants:

- static permission names
- static role-permission mapping

Treat as private/dynamic unless a carefully keyed private strategy exists:

- current actor
- memberships
- resource policies
- ownership checks
- subscription-sensitive permissions

Do not put `use cache` around a function that reads cookies, session state, authenticated Supabase clients, or current-user permissions.

## Errors and status semantics

Use consistent semantics:

```txt
401 / unauthenticated -> no trusted actor/session
403 / forbidden       -> actor exists but lacks permission
404 / unavailable     -> conceal resource existence when appropriate
```

Do not leak another tenant's resource data in error messages.

## Auditing

For security-sensitive operations, consider recording:

- actor ID
- permission/action
- resource type and ID
- tenant ID
- timestamp
- outcome
- relevant metadata without secrets

Typical audit-worthy actions include role changes, user management, billing changes, exports, destructive operations, and service-role workflows.

## Tests

At minimum, test the permission matrix and every feature policy.

Example matrix:

```txt
admin   can delete any project when the product rule allows it
manager can update projects in their organization
manager cannot update another organization's project
member  can read permitted projects
member  cannot delete projects
owner   can update their own resource when ownership grants it
anonymous actors are rejected
suspended actors are rejected when status is part of policy
```

Test four layers separately when applicable:

1. `hasPermission` role matrix tests.
2. Pure feature policy tests.
3. Server Action/route integration tests.
4. Supabase RLS tests.

## Review checklist

- [ ] Authentication and authorization are distinct.
- [ ] Roles and permissions come from trusted server-side data.
- [ ] Permission names use business language.
- [ ] Role mappings are centralized.
- [ ] Deny-by-default behavior is explicit.
- [ ] Feature policies enforce tenant, ownership, and resource-state rules.
- [ ] Every Server Action and Route Handler authorizes protected behavior.
- [ ] UI checks are repeated on the server.
- [ ] Middleware is not the only enforcement layer.
- [ ] RLS remains enabled and tested where applicable.
- [ ] Service-role clients are narrow and audited.
- [ ] Actor-specific authorization is not publicly cached.
- [ ] Cross-tenant existence and data are not leaked.
- [ ] Permission and policy tests cover positive and negative cases.
