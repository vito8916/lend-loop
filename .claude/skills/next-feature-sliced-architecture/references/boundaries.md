# Import boundaries

## Allowed default dependency flow

```txt
app -> features -> shared
app -> server
features -> server
features -> shared
```

Authorization-specific flow:

```txt
app/server entry point -> server/auth -> server/authorization
feature action/read     -> feature policy -> server/authorization
feature policy          -> feature types + server authorization types/checks
```

## Forbidden by default

```txt
shared -> features
server low-level infrastructure -> feature business/UI code
client component -> server-only module
feature A -> feature B without stable public API
server/authorization -> feature UI or route code
```

## Why boundaries matter

Feature-based architecture fails when everything imports everything. The folder structure is only useful if dependency direction is clear.

Global authorization primitives may define roles, permissions, actor types, and generic guards. Contextual resource rules remain inside the owning feature so that `server/authorization` does not become a business-logic dumping ground.

## Feature-to-feature communication

When one feature needs another:

1. Prefer composition in `app/` or a higher-level use case.
2. Use a narrow public API from the depended-on feature.
3. Extract truly generic code to `shared/`.
4. Merge features if they are not actually independent.

Do not put cross-feature business orchestration in `shared/`.

## Examples

Good:

```tsx
// app/(dashboard)/projects/page.tsx
import { ProjectList } from '@/features/projects/components/project-list'
```

Bad:

```tsx
// shared/components/sidebar.tsx
import { BillingStatus } from '@/features/billing/components/billing-status'
```

Better:

```tsx
// app/(dashboard)/layout.tsx
import { DashboardSidebar } from '@/shared/components/layout/dashboard-sidebar'
import { BillingStatus } from '@/features/billing/components/billing-status'
```

Good authorization boundary:

```ts
// features/projects/authorization/project.policy.ts
import { hasPermission } from '@/server/authorization/has-permission'
```

Bad authorization boundary:

```ts
// server/authorization/authorize-project.ts
import { ProjectCard } from '@/features/projects/components/project-card'
```
