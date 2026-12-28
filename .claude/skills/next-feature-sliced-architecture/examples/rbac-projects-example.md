# Projects feature with RBAC

This example shows the intended separation between global authorization primitives and a feature-owned resource policy.

## Global authorization types

```ts
// src/server/authorization/types.ts
export type Role = 'admin' | 'manager' | 'member'

export type Permission =
  | 'projects:create'
  | 'projects:read'
  | 'projects:update'
  | 'projects:delete'
  | 'users:manage'

export type AuthorizationActor = {
  id: string
  role: Role
  organizationId: string | null
}
```

## Role mapping

```ts
// src/server/authorization/role-permissions.ts
import 'server-only'

import type { Permission, Role } from './types'

export const rolePermissions = {
  admin: [
    'projects:create',
    'projects:read',
    'projects:update',
    'projects:delete',
    'users:manage',
  ],
  manager: ['projects:create', 'projects:read', 'projects:update'],
  member: ['projects:read'],
} as const satisfies Record<Role, readonly Permission[]>
```

## Generic check

```ts
// src/server/authorization/has-permission.ts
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

## Feature policy

```ts
// src/features/projects/authorization/project.policy.ts
import 'server-only'

import { hasPermission } from '@/server/authorization/has-permission'
import type { AuthorizationActor } from '@/server/authorization/types'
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

export function canDeleteProject(
  actor: AuthorizationActor,
  project: Project,
): boolean {
  if (!hasPermission(actor, 'projects:delete')) return false
  return actor.role === 'admin' || actor.id === project.ownerId
}
```

## Server Action

```ts
// src/features/projects/actions/update-project.ts
'use server'

import { revalidateTag } from 'next/cache'
import { requireActor } from '@/server/auth/require-authentication'
import { canUpdateProject } from '../authorization/project.policy'
import { getProjectById } from '../data/get-project-by-id'
import { persistProjectUpdate } from '../data/update-project'
import { updateProjectSchema } from '../schemas/project.schema'

export async function updateProject(input: unknown) {
  const parsed = updateProjectSchema.safeParse(input)

  if (!parsed.success) {
    return {
      ok: false,
      error: 'Invalid input',
      fieldErrors: parsed.error.flatten().fieldErrors,
    }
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

## Policy tests

```ts
// src/features/projects/authorization/project.policy.test.ts
import { describe, expect, it } from 'vitest'
import { canUpdateProject } from './project.policy'

const project = {
  id: 'project-1',
  ownerId: 'owner-1',
  organizationId: 'org-1',
  name: 'Project',
}

describe('canUpdateProject', () => {
  it('allows a manager in the same organization', () => {
    expect(
      canUpdateProject(
        { id: 'manager-1', role: 'manager', organizationId: 'org-1' },
        project,
      ),
    ).toBe(true)
  })

  it('denies a manager from another organization', () => {
    expect(
      canUpdateProject(
        { id: 'manager-2', role: 'manager', organizationId: 'org-2' },
        project,
      ),
    ).toBe(false)
  })
})
```
