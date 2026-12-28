# Server Actions

## Placement

Keep actions inside the feature:

```txt
src/features/projects/actions/create-project.ts
src/features/projects/actions/update-project.ts
```

## Required behavior

Every protected action should:

1. Parse and validate untrusted input.
2. Resolve a trusted authenticated actor on the server.
3. Load the target resource using trusted data access.
4. Authorize the requested permission or feature policy.
5. Call feature-owned data/domain functions.
6. Record an audit event when the operation is security-sensitive.
7. Revalidate only affected paths or tags.
8. Return a stable result shape without leaking sensitive details.

## Security rules

- Never trust user IDs, roles, permissions, tenant IDs, owner IDs, or prices from form data.
- Never assume a hidden or disabled button protects an action.
- Never rely on a protected layout or middleware as the action's only authorization check.
- Prefer a not-found-style result when distinguishing forbidden from missing would reveal another tenant's resource.
- Keep service-role/admin clients out of ordinary user actions.

## Result shape

```ts
type ActionResult<T = void> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> }
```

## Anti-pattern

```ts
'use server'

export async function deleteProject(projectId: string, userRole: string) {
  if (userRole !== 'admin') return
  // The role came from the browser and the resource was never policy-checked.
}
```
