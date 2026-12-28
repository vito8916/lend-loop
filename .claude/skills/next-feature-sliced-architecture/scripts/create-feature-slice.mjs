#!/usr/bin/env node
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const args = process.argv.slice(2)
const feature = args[0]
const routeIndex = args.indexOf('--route')
const route = routeIndex >= 0 ? args[routeIndex + 1] : null
const withRbac = args.includes('--rbac')
const routeUrl = route
  ? `/${route
      .split('/')
      .filter((segment) => segment && !(segment.startsWith('(') && segment.endsWith(')')))
      .join('/')}`
  : `/${feature}`

if (!feature || feature.startsWith('--')) {
  console.error(
    'Usage: node create-feature-slice.mjs <feature-name> [--route dashboard/projects] [--rbac]',
  )
  process.exit(1)
}

if (routeIndex >= 0 && !route) {
  console.error('The --route option requires a route path.')
  process.exit(1)
}

if (!/^[a-z][a-z0-9-]*$/.test(feature)) {
  console.error('Feature name must use lowercase kebab-case.')
  process.exit(1)
}

const root = process.cwd()
const srcRoot = join(root, 'src')
const featureRoot = join(srcRoot, 'features', feature)
const pascal = toPascalCase(feature)
const singular = singularize(feature)
const singularPascal = toPascalCase(singular)

async function exists(path) {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function writeNew(path, content) {
  if (await exists(path)) {
    console.log(`skip existing ${relative(path)}`)
    return false
  }

  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, content, 'utf8')
  console.log(`created ${relative(path)}`)
  return true
}

function relative(path) {
  return path.replace(`${root}/`, '')
}

function toPascalCase(value) {
  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}

function singularize(value) {
  if (value.endsWith('ies')) return `${value.slice(0, -3)}y`
  if (value.endsWith('sses')) return value.slice(0, -2)
  if (value.endsWith('s')) return value.slice(0, -1)
  return value
}

async function ensurePermissions(permissionPath) {
  const featurePermissions = [
    `${feature}:create`,
    `${feature}:read`,
    `${feature}:update`,
    `${feature}:delete`,
  ]

  if (!(await exists(permissionPath))) {
    const entries = featurePermissions.map((permission) => `  '${permission}',`).join('\n')
    await writeNew(
      permissionPath,
      `import 'server-only'\n\nexport const permissions = [\n${entries}\n] as const\n\nexport type Permission = (typeof permissions)[number]\n`,
    )
    return
  }

  let content = await readFile(permissionPath, 'utf8')
  const missing = featurePermissions.filter(
    (permission) => !content.includes(`'${permission}'`) && !content.includes(`"${permission}"`),
  )

  if (missing.length === 0) {
    console.log(`permissions already present for ${feature}`)
    return
  }

  const marker = '] as const'
  const markerIndex = content.indexOf(marker)

  if (markerIndex === -1) {
    console.warn(
      `could not update ${relative(permissionPath)} automatically; add ${missing.join(', ')} manually`,
    )
    return
  }

  const insertion = missing.map((permission) => `  '${permission}',\n`).join('')
  content = `${content.slice(0, markerIndex)}${insertion}${content.slice(markerIndex)}`
  await writeFile(permissionPath, content, 'utf8')
  console.log(`updated ${relative(permissionPath)} with ${missing.length} permissions`)
}

await mkdir(join(featureRoot, 'components'), { recursive: true })
await mkdir(join(featureRoot, 'actions'), { recursive: true })
await mkdir(join(featureRoot, 'schemas'), { recursive: true })
await mkdir(join(featureRoot, 'data'), { recursive: true })
await mkdir(join(featureRoot, 'lib'), { recursive: true })
await mkdir(join(featureRoot, 'types'), { recursive: true })

if (withRbac) {
  await mkdir(join(featureRoot, 'authorization'), { recursive: true })
}

await writeNew(
  join(featureRoot, 'components', `${feature}-list.tsx`),
  `import { get${pascal} } from '../data/get-${feature}'\n\nexport async function ${pascal}List() {\n  const items = await get${pascal}()\n\n  return (\n    <div>\n      {items.map((item) => (\n        <div key={item.id}>{item.name}</div>\n      ))}\n    </div>\n  )\n}\n`,
)

await writeNew(
  join(featureRoot, 'components', `create-${singular}-form.tsx`),
  `'use client'\n\nimport { useState } from 'react'\n\nexport function Create${singularPascal}Form() {\n  const [name, setName] = useState('')\n\n  return (\n    <form>\n      <input value={name} onChange={(event) => setName(event.target.value)} />\n      <button type="submit">Create</button>\n    </form>\n  )\n}\n`,
)

const actionAuthorization = withRbac
  ? `import { requireActor } from '@/server/auth/require-authentication'\nimport { canCreate${singularPascal} } from '../authorization/${singular}.policy'\n`
  : ''

const actionAuthorizationBody = withRbac
  ? `\n  const actor = await requireActor()\n\n  if (!canCreate${singularPascal}(actor)) {\n    return { ok: false, error: 'Forbidden' }\n  }\n`
  : '\n  // TODO: authenticate, authorize, and persist using this feature\'s data functions.\n'

await writeNew(
  join(featureRoot, 'actions', `create-${singular}.ts`),
  `'use server'\n\nimport { revalidatePath } from 'next/cache'\n${actionAuthorization}import { ${singular}Schema } from '../schemas/${feature}.schema'\n\nexport async function create${singularPascal}(formData: FormData) {\n  const parsed = ${singular}Schema.safeParse({\n    name: formData.get('name'),\n  })\n\n  if (!parsed.success) {\n    return { ok: false, error: 'Invalid input', fieldErrors: parsed.error.flatten().fieldErrors }\n  }\n${actionAuthorizationBody}\n  // TODO: persist using this feature's data functions. Never trust actor/tenant identity from formData.\n\n  revalidatePath('${routeUrl}')\n  return { ok: true, message: '${singularPascal} created' }\n}\n`,
)

await writeNew(
  join(featureRoot, 'schemas', `${feature}.schema.ts`),
  `import { z } from 'zod'\n\nexport const ${singular}Schema = z.object({\n  name: z.string().min(1, 'Name is required'),\n})\n\nexport type ${singularPascal}Input = z.infer<typeof ${singular}Schema>\n`,
)

await writeNew(
  join(featureRoot, 'data', `get-${feature}.ts`),
  `import 'server-only'\n\nimport type { ${singularPascal} } from '../types/${feature}.types'\n\nexport async function get${pascal}(): Promise<${singularPascal}[]> {\n  // TODO: replace with real server-side data access and tenant scoping when applicable.\n  return []\n}\n`,
)

const resourceFields = withRbac
  ? `\n  ownerId: string\n  organizationId: string | null`
  : ''

await writeNew(
  join(featureRoot, 'types', `${feature}.types.ts`),
  `export type ${singularPascal} = {\n  id: string\n  name: string${resourceFields}\n}\n`,
)

if (withRbac) {
  const authorizationRoot = join(srcRoot, 'server', 'authorization')
  const authRoot = join(srcRoot, 'server', 'auth')

  await mkdir(authorizationRoot, { recursive: true })
  await mkdir(authRoot, { recursive: true })

  await ensurePermissions(join(authorizationRoot, 'permissions.ts'))

  await writeNew(
    join(authorizationRoot, 'types.ts'),
    `export type Role = 'admin' | 'manager' | 'member'\n\nexport type AuthorizationActor = {\n  id: string\n  role: Role\n  organizationId: string | null\n}\n`,
  )

  await writeNew(
    join(authorizationRoot, 'role-permissions.ts'),
    `import 'server-only'\n\nimport type { Permission } from './permissions'\nimport type { Role } from './types'\n\n// Deny by default. Grant only permissions required by the product.\nexport const rolePermissions = {\n  admin: [],\n  manager: [],\n  member: [],\n} as const satisfies Record<Role, readonly Permission[]>\n`,
  )

  await writeNew(
    join(authorizationRoot, 'has-permission.ts'),
    `import 'server-only'\n\nimport { rolePermissions } from './role-permissions'\nimport type { Permission } from './permissions'\nimport type { AuthorizationActor } from './types'\n\nexport function hasPermission(\n  actor: AuthorizationActor,\n  permission: Permission,\n): boolean {\n  return (rolePermissions[actor.role] as readonly Permission[]).includes(permission)\n}\n`,
  )

  await writeNew(
    join(authorizationRoot, 'authorization-error.ts'),
    `import type { Permission } from './permissions'\n\nexport class AuthorizationError extends Error {\n  constructor(public readonly permission: Permission) {\n    super('Forbidden')\n    this.name = 'AuthorizationError'\n  }\n}\n`,
  )

  await writeNew(
    join(authorizationRoot, 'authorize.ts'),
    `import 'server-only'\n\nimport { AuthorizationError } from './authorization-error'\nimport { hasPermission } from './has-permission'\nimport type { Permission } from './permissions'\nimport type { AuthorizationActor } from './types'\n\nexport function authorize(\n  actor: AuthorizationActor,\n  permission: Permission,\n): void {\n  if (!hasPermission(actor, permission)) {\n    throw new AuthorizationError(permission)\n  }\n}\n`,
  )

  await writeNew(
    join(authorizationRoot, 'index.ts'),
    `export { authorize } from './authorize'\nexport { AuthorizationError } from './authorization-error'\nexport { hasPermission } from './has-permission'\nexport { permissions } from './permissions'\nexport type { Permission } from './permissions'\nexport type { AuthorizationActor, Role } from './types'\n`,
  )

  await writeNew(
    join(authRoot, 'get-current-actor.ts'),
    `import 'server-only'\n\nimport type { AuthorizationActor } from '@/server/authorization/types'\n\nexport async function getCurrentActor(): Promise<AuthorizationActor | null> {\n  // TODO: resolve the actor from the trusted server session and membership source.\n  // Never accept role or organizationId from the browser.\n  return null\n}\n`,
  )

  await writeNew(
    join(authRoot, 'require-authentication.ts'),
    `import 'server-only'\n\nimport { getCurrentActor } from './get-current-actor'\n\nexport async function requireActor() {\n  const actor = await getCurrentActor()\n\n  if (!actor) {\n    throw new Error('Unauthenticated')\n  }\n\n  return actor\n}\n`,
  )

  await writeNew(
    join(featureRoot, 'authorization', `${singular}.policy.ts`),
    `import 'server-only'\n\nimport { hasPermission } from '@/server/authorization/has-permission'\nimport type { AuthorizationActor } from '@/server/authorization/types'\nimport type { ${singularPascal} } from '../types/${feature}.types'\n\nexport function canCreate${singularPascal}(actor: AuthorizationActor): boolean {\n  return hasPermission(actor, '${feature}:create')\n}\n\nexport function canRead${singularPascal}(\n  actor: AuthorizationActor,\n  resource: ${singularPascal},\n): boolean {\n  if (!hasPermission(actor, '${feature}:read')) return false\n  if (actor.role === 'admin') return true\n\n  return (\n    actor.organizationId !== null &&\n    actor.organizationId === resource.organizationId\n  )\n}\n\nexport function canUpdate${singularPascal}(\n  actor: AuthorizationActor,\n  resource: ${singularPascal},\n): boolean {\n  if (!hasPermission(actor, '${feature}:update')) return false\n  if (actor.role === 'admin') return true\n\n  return (\n    actor.id === resource.ownerId ||\n    (actor.organizationId !== null &&\n      actor.organizationId === resource.organizationId)\n  )\n}\n\nexport function canDelete${singularPascal}(\n  actor: AuthorizationActor,\n  resource: ${singularPascal},\n): boolean {\n  if (!hasPermission(actor, '${feature}:delete')) return false\n  return actor.role === 'admin' || actor.id === resource.ownerId\n}\n`,
  )

  await writeNew(
    join(featureRoot, 'authorization', `${singular}.policy.test.ts`),
    `import { describe, it } from 'vitest'\n\nimport {\n  canCreate${singularPascal},\n  canDelete${singularPascal},\n  canRead${singularPascal},\n  canUpdate${singularPascal},\n} from './${singular}.policy'\n\ndescribe('${singularPascal} authorization policy', () => {\n  it.todo('configures explicit role permissions before enabling access')\n  it.todo('allows expected same-tenant operations')\n  it.todo('denies cross-tenant operations')\n  it.todo('enforces ownership rules')\n  it.todo('covers create/read/update/delete policies')\n\n  void canCreate${singularPascal}\n  void canRead${singularPascal}\n  void canUpdate${singularPascal}\n  void canDelete${singularPascal}\n})\n`,
  )
}

await writeNew(
  join(featureRoot, 'index.ts'),
  `export { ${pascal}List } from './components/${feature}-list'\nexport { Create${singularPascal}Form } from './components/create-${singular}-form'\nexport type { ${singularPascal} } from './types/${feature}.types'\n`,
)

if (route) {
  const routeRoot = join(srcRoot, 'app', route)
  await mkdir(routeRoot, { recursive: true })
  await writeNew(
    join(routeRoot, 'page.tsx'),
    `import { ${pascal}List, Create${singularPascal}Form } from '@/features/${feature}'\n\nexport default function ${pascal}Page() {\n  return (\n    <main>\n      <h1>${pascal}</h1>\n      <Create${singularPascal}Form />\n      <${pascal}List />\n    </main>\n  )\n}\n`,
  )
}

if (withRbac) {
  console.log('\nRBAC scaffold created with deny-by-default role mappings.')
  console.log('Review src/server/authorization/role-permissions.ts before enabling access.')
  console.log('Adapt feature policies and align them with database/RLS constraints.')
}
