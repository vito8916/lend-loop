---
name: next-feature-sliced-architecture
description: Apply, review, or migrate a Next.js App Router project to a feature-based vertical slice architecture. Use when designing project structure, creating features, organizing Server Components, Client Components, Server Actions, RBAC/authorization, multi-tenancy, Supabase/RLS data access, caching, shared UI, route groups, import boundaries, tests, or migration plans for Next.js projects.
---

# Next Feature-Sliced Architecture Skill

Use this skill when the user wants to design, create, review, refactor, or enforce a Next.js project architecture based on feature-based vertical slicing.

The goal is to help the agent produce maintainable Next.js App Router projects where business capabilities are organized as vertical slices instead of scattered technical layers.

## Core principle

Organize the application around business features, not technical file types.

Prefer this mental model:

```txt
app/       -> routing, layouts, loading, error, route handlers, metadata composition
features/  -> business capabilities / vertical slices
shared/    -> reusable UI primitives and generic utilities
server/    -> backend-only infrastructure and cross-feature server services
config/    -> app-wide constants and configuration
```

Avoid the default long-term mess:

```txt
components/
hooks/
services/
utils/
types/
actions/
```

This skill should not blindly create folders. It should create the minimum useful structure and expand only when the feature needs it.

## Default target stack

Assume this target stack unless the repository clearly indicates otherwise:

- Next.js App Router
- TypeScript
- React Server Components by default
- Client Components only when interactivity requires them
- Server Actions for mutations when appropriate
- Zod or equivalent schema validation
- Tailwind CSS
- shadcn/ui or reusable UI primitives
- Supabase-compatible data access when the project uses Supabase
- RBAC plus feature-owned resource policies when the app has roles or protected capabilities
- Tenant, ownership, and RLS enforcement when the product is multi-tenant
- Next.js built-in caching when data is public/cacheable

## Architectural vocabulary

Use these terms consistently:

- **Feature**: a business capability such as `auth`, `projects`, `billing`, `users`, `reports`, `settings`, `notifications`.
- **Vertical slice**: all code needed for a feature, colocated by business concern.
- **Route**: URL-level composition inside `app/`.
- **Shared**: feature-agnostic reusable code.
- **Server infrastructure**: app-wide backend clients and low-level integrations.
- **Boundary**: import direction rule that prevents accidental coupling.
- **Actor**: trusted authenticated identity resolved on the server.
- **Role**: named grouping of broad capabilities, such as `admin`, `manager`, or `member`.
- **Permission**: business capability such as `projects:update` or `users:manage`.
- **Policy**: feature-owned contextual authorization rule that considers the actor and resource.
- **Tenant boundary**: organization/workspace scope that prevents cross-tenant data access.

## Recommended root structure

When creating or reviewing a project, prefer:

```txt
src/
  app/
  features/
  shared/
  server/
  config/
```

Optional folders when justified:

```txt
src/
  lib/          -> only for legacy compatibility or tiny apps; prefer shared/server
  modules/      -> avoid if using features; do not duplicate concepts
  test/         -> test setup, mocks, factories
  styles/       -> global design tokens if not inside app/globals.css
```

For a full example, read `assets/templates/root-structure.txt`.

## Responsibilities by folder

### `src/app/`

Use `app/` for:

- routes and route groups
- `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- route handlers under `route.ts`
- metadata composition
- high-level feature composition

Do not put most business logic directly inside `app/`.

Good:

```tsx
// src/app/(dashboard)/projects/page.tsx
import { ProjectList } from '@/features/projects/components/project-list'
import { CreateProjectButton } from '@/features/projects/components/create-project-button'

export default function ProjectsPage() {
  return (
    <main>
      <CreateProjectButton />
      <ProjectList />
    </main>
  )
}
```

Bad:

```txt
src/app/(dashboard)/projects/
  page.tsx
  project-card.tsx
  create-project.action.ts
  project.schema.ts
  project-permissions.ts
  paypal-project-limit.ts
  supabase-project-queries.ts
```

Use private route folders like `_components` only for route-only composition that should not become a feature.

### `src/features/`

Use `features/` for product/business capabilities.

A mature feature may look like this:

```txt
src/features/projects/
  components/
  actions/
  schemas/
  data/
  lib/
  authorization/
  hooks/
  types/
  constants.ts
  index.ts
```

But a small feature can stay flat:

```txt
src/features/projects/
  project-card.tsx
  create-project-form.tsx
  actions.ts
  schema.ts
  queries.ts
  types.ts
```

Only add subfolders when the feature has enough files to justify them.

Recommended meanings:

- `components/`: feature UI components.
- `actions/`: Server Actions for mutations and server-side form handling.
- `schemas/`: validation schemas and parsed input contracts.
- `data/`: database queries and server-only read models for this feature.
- `lib/`: feature-specific domain logic, mapping, calculations, and simple permissions.
- `authorization/`: resource policies and policy tests when authorization is substantial.
- `hooks/`: client-side hooks specific to this feature.
- `types/`: feature-specific TypeScript types.
- `constants.ts`: feature-specific constants.
- `index.ts`: optional public feature API; use carefully.

### `src/shared/`

Use `shared/` only for code that is truly feature-agnostic.

Examples:

```txt
src/shared/
  components/ui/
  components/layout/
  components/feedback/
  lib/cn.ts
  lib/format-date.ts
  lib/format-currency.ts
  hooks/use-media-query.ts
  types/api-response.ts
```

Rules:

- `shared/` must not import from `features/`.
- `shared/` must not know about business entities such as projects, billing, subscriptions, or users.
- Do not move code to `shared/` because it might be reused later.
- Promote to `shared/` only after real reuse exists.

### `src/server/`

Use `server/` for backend-only, cross-feature infrastructure.

Examples:

```txt
src/server/
  db/
  auth/
  authorization/
  cache/
  email/
  storage/
  payments/
  supabase/
```

Rules:

- `server/` can contain low-level clients and adapters.
- `server/auth/` resolves sessions and trusted actors.
- `server/authorization/` contains app-wide roles, permissions, role mappings, authorization errors, and generic checks.
- Feature-specific ownership, tenant, and resource-state policies stay inside the owning feature.
- `server/` should not contain other feature-specific business rules.
- Mark server-only modules with `import 'server-only'` when appropriate.
- Client Components must never import from `server/`.

### `src/config/`

Use `config/` for app-wide configuration:

```txt
src/config/
  site.ts
  navigation.ts
  env.ts
  routes.ts
```

Do not put feature-specific constants here.

## Import boundary rules

Default dependency direction:

```txt
app -> features -> shared
app -> server
features -> server
features -> shared
config -> shared allowed only if needed
```

Forbidden by default:

```txt
shared -> features
shared -> server, unless the file is explicitly server-only and belongs elsewhere
server -> features
feature A -> feature B, unless explicitly exposed through a stable public API
client component -> server-only module
```

When one feature needs another feature, prefer one of these:

1. Lift shared generic code to `shared/`.
2. Move cross-feature business orchestration to a higher-level route or server use case.
3. Expose a narrow public API from the depended-on feature.
4. Reconsider whether the boundary is wrong and the features should be merged.

Never create a `shared` dumping ground to avoid thinking about ownership.

## Server Components and Client Components

Default to Server Components.

Use a Client Component only when it needs:

- `useState`, `useEffect`, `useReducer`, browser APIs, event handlers
- form UI with client-side interactivity
- drag-and-drop, charts, uncontrolled browser widgets
- client-side state stores such as Zustand

Split components instead of making a whole route client-side.

Good:

```txt
features/projects/components/project-list.tsx          -> Server Component
features/projects/components/create-project-form.tsx   -> Client Component
features/projects/actions/create-project.ts            -> Server Action
features/projects/data/get-projects.ts                 -> server-only query
```

Bad:

```tsx
'use client'

// A full page became client-side only because one button needed state.
```

## Server Actions

Use Server Actions for mutations when they fit the UX.

Place them close to the feature:

```txt
src/features/projects/actions/create-project.ts
src/features/projects/actions/delete-project.ts
```

Server Action rules:

- Validate input with a schema.
- Authenticate/authorize on the server.
- Call feature data/domain functions, not raw database code everywhere.
- Return a predictable result shape.
- Revalidate paths or tags intentionally.
- Never trust client-provided user IDs.

Preferred result shape:

```ts
type ActionResult<T = void> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> }
```

## Authentication, RBAC, and feature policies

When the application has roles, permissions, admin areas, organizations, teams, ownership rules, or protected mutations, apply authorization as an architectural concern rather than scattered `role === 'admin'` checks.

Use this model:

```txt
authentication -> resolve a trusted actor
RBAC           -> role grants broad permissions
feature policy -> permission plus tenant/ownership/resource context
RLS/database   -> final data boundary
```

Recommended placement:

```txt
src/server/auth/
  get-current-actor.ts
  require-authentication.ts

src/server/authorization/
  types.ts
  permissions.ts
  role-permissions.ts
  has-permission.ts
  authorize.ts
  authorization-error.ts

src/features/projects/authorization/
  project.policy.ts
  project.policy.test.ts
```

Rules:

- Deny by default.
- Resolve roles, tenant IDs, and memberships from trusted server-side data.
- Never trust user IDs, roles, permissions, owner IDs, or organization IDs supplied by the client.
- Use centralized permission vocabulary such as `projects:update`; avoid duplicating role matrices inside features.
- Keep contextual ownership, tenant, subscription, and resource-state rules inside feature policies.
- Authorize every protected Server Action, Route Handler, server read, and background/system workflow.
- UI checks are for user experience only; repeat the check at the server boundary.
- Route groups and middleware may perform coarse gating, but they are not the only enforcement layer.
- Do not publicly cache current-actor or resource-specific authorization decisions.
- Use application authorization together with RLS, not instead of RLS.
- Test the permission matrix, policies, server entry points, and RLS separately.

For full guidance and implementation examples, read `references/rbac-and-authorization.md` and `examples/rbac-projects-example.md`.

## Data access and Supabase

When the project uses Supabase:

- Keep Supabase clients in `src/server/supabase/` or similar.
- Use server-side auth patterns for authenticated data.
- Treat data depending on cookies/session as private and dynamic.
- Do not apply public cache patterns to user-specific data.
- Keep RLS enabled and treat it as the database enforcement layer, not a replacement for clear application-level authorization.
- Express tenant and ownership boundaries in RLS where applicable.
- Treat service-role/admin clients as RLS-bypassing infrastructure and restrict them to narrow audited flows.
- Consider claim freshness when roles or memberships can change during a session.
- Feature data functions should live in the feature when they represent business reads/writes.

Suggested structure:

```txt
src/server/supabase/
  client.ts
  server.ts
  admin.ts
  middleware.ts

src/features/projects/data/
  get-projects.ts
  get-project-by-id.ts
  create-project.ts
```

For authenticated reads, assume dynamic unless proven otherwise.

For public reads, consider Next.js caching primitives or `fetch` cache/revalidation.

## Cache Components and caching guidance

When the project uses Next.js Cache Components or `use cache` patterns:

- Separate public/cacheable data from private/session-dependent data.
- Do not cache functions that read cookies, headers, sessions, or authenticated Supabase clients.
- Cache public reference data, marketing content, static plans, public catalog data, feature flags that are not user-specific, and external public APIs when safe.
- Keep authenticated dashboard data dynamic.
- Prefer tag-based or explicit revalidation where stale data must be invalidated after mutations.

Decision rule:

```txt
Does this data vary by logged-in user or cookie/session?
  yes -> do not use public cache / use dynamic server read
  no  -> may use cache/revalidate/tag strategy
```

## Route groups

Use route groups to organize product areas without changing URLs:

```txt
src/app/
  (marketing)/
  (auth)/
  (dashboard)/
  (admin)/
```

Keep route groups focused on layout and access patterns.

Do not duplicate feature folders under every route group.

## Feature naming

Use business language, not technical language.

Good:

```txt
auth
billing
projects
subscriptions
reports
users
settings
notifications
```

Avoid:

```txt
forms-ui
api-calls
data-fetching
crud
modals
```

## Feature public API

For large features, optionally expose a public API through `index.ts`:

```ts
export { ProjectList } from './components/project-list'
export { CreateProjectButton } from './components/create-project-button'
export type { Project } from './types/project'
```

Use this carefully. Do not export everything.

Avoid barrel files when they create circular dependencies, hide server/client boundaries, or make tree-shaking confusing.

## Testing strategy

Prefer tests close to the behavior they validate:

```txt
src/features/projects/
  lib/can-create-project.test.ts
  schemas/create-project.schema.test.ts
  actions/create-project.test.ts
```

For UI and integration tests:

```txt
tests/e2e/projects.spec.ts
tests/integration/projects-create.spec.ts
```

Testing priorities:

1. Role-permission matrix and deny-by-default behavior.
2. Feature policies, including tenant, ownership, and negative cases.
3. Domain rules and schema validation edge cases.
4. Server Actions, Route Handlers, and data writes.
5. Supabase RLS policies when applicable.
6. Critical UI flows.
7. Import boundary enforcement.

## Migration workflow

When asked to migrate an existing project:

1. Inspect current structure.
2. Identify business features from routes, page names, database entities, and user flows.
3. Create a feature map.
4. Move feature-owned components, actions, schemas, queries, hooks, and types into `features/<feature>/`.
5. Keep route files in `app/` thin.
6. Move generic UI/utilities into `shared/` only after confirming real reuse.
7. Move backend clients/infrastructure into `server/`.
8. Fix imports.
9. Check server/client boundaries.
10. Run typecheck, lint, tests, and build if available.
11. Summarize what moved and any remaining architecture debt.

Use `references/migration-checklist.md` for detailed steps.

## New feature workflow

When creating a new feature:

1. Name the feature using business language.
2. Decide whether it needs a route in `app/`.
3. Create the smallest useful slice.
4. Add Server Components by default.
5. Add Client Components only for browser interactivity.
6. Add schema validation for inputs.
7. Add Server Actions for mutations.
8. Add data functions for reads/writes.
9. Add tests for domain rules and schema validation.
10. Export only the components/types the route needs.

Use `scripts/create-feature-slice.mjs` if scaffolding is requested.

## Review checklist

When reviewing a project or PR, check:

- Are routes thin?
- Are features named by business capability?
- Is feature code colocated?
- Is `shared/` truly generic?
- Is `server/` free from feature-specific business logic?
- Are Client Components minimal?
- Are server-only files protected from client imports?
- Are Server Actions validating and authorizing input?
- Are roles and permissions centralized and resolved from trusted server data?
- Do feature policies enforce tenant, ownership, and resource-state rules?
- Are UI authorization checks repeated at server entry points?
- Is RLS preserved and are service-role bypasses narrowly scoped?
- Is authenticated Supabase data treated as dynamic/private?
- Is public/cacheable data clearly separated?
- Are import boundaries respected?
- Are tests close to feature rules?
- Are there unnecessary abstractions?

## Output style for the agent

When applying this skill, produce practical implementation output.

For architecture proposals, include:

1. Recommended structure.
2. Folder responsibilities.
3. Import boundary rules.
4. Server/client component strategy.
5. Authentication, RBAC, policy, and tenant/RLS strategy when applicable.
6. Data access and caching strategy.
7. Example feature slice.
8. Migration or adoption steps.

For code changes, include:

1. Files created/modified.
2. Important decisions.
3. Commands run.
4. Any errors or skipped validations.
5. Remaining TODOs.

Do not over-explain generic architecture theory when the user asks for implementation.

## Hard rules

- Do not put everything inside `app/` unless the project is intentionally tiny.
- Do not create global folders like `components/`, `hooks/`, `services/`, and `types/` as the primary architecture for a growing app.
- Do not make full pages Client Components just because one child needs interactivity.
- Do not import server-only modules into Client Components.
- Do not use `shared/` as a dumping ground.
- Do not cache user-specific data that depends on cookies/session/auth.
- Do not bypass Supabase RLS assumptions with unsafe admin clients in normal user flows.
- Do not trust client-provided roles, permissions, user IDs, tenant IDs, or ownership fields.
- Do not rely on hidden UI, route groups, middleware, or client redirects as the sole authorization control.
- Do not publicly cache actor-specific permissions or resource authorization decisions.
- Do not scatter direct role checks when a permission or feature policy should own the decision.
- Do not move code before understanding whether it is route-specific, feature-specific, shared, or infrastructure.
- Do not create abstractions before there is a concrete need.

## Supporting files

Use these supporting files when needed:

- `assets/templates/root-structure.txt` — complete recommended structure.
- `assets/templates/feature-slice-template.txt` — feature slice template.
- `assets/templates/rbac-template.txt` — RBAC and feature policy structure.
- `assets/templates/agents-snippet.md` — optional AGENTS.md snippet.
- `assets/templates/cursor-rules.md` — optional Cursor rules.
- `references/boundaries.md` — import boundary details.
- `references/server-client-components.md` — RSC/client guidance.
- `references/server-actions.md` — Server Action rules.
- `references/supabase-and-auth.md` — Supabase/auth guidance.
- `references/rbac-and-authorization.md` — RBAC, policies, tenancy, RLS, enforcement, and testing.
- `references/cache-components.md` — Cache Components guidance.
- `references/migration-checklist.md` — migration steps.
- `references/review-checklist.md` — architecture review checklist.
- `examples/rbac-projects-example.md` — end-to-end RBAC example.
- `scripts/create-feature-slice.mjs` — scaffold a feature.
- `scripts/analyze-boundaries.mjs` — basic boundary analysis.
