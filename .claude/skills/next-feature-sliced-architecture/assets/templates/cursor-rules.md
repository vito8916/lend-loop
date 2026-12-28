# Cursor Rules: Next Feature-Sliced Architecture

You are working in a Next.js App Router project organized by feature-based vertical slices.

## Follow this structure

```txt
src/app       -> routes and layouts only
src/features  -> business features and feature policies
src/shared    -> generic reusable UI/utilities
src/server    -> backend-only infrastructure, authentication, and global authorization primitives
src/config    -> app-wide config
```

## Required behavior

- Before adding files, decide whether the code is route-specific, feature-specific, shared, or server infrastructure.
- Keep `page.tsx` files thin.
- Put feature UI, schemas, actions, queries, policies, hooks, and types under `src/features/<feature>`.
- Default to React Server Components.
- Add `use client` only to the smallest component that needs client-side behavior.
- Never import `src/server` modules into Client Components.
- Never import `src/features` from `src/shared`.
- Never cache authenticated user-specific Supabase data.
- Use Server Actions for mutations when appropriate; validate and authorize all input.
- Do not create premature abstractions or dumping-ground folders.

## RBAC and authorization

- Resolve an authenticated actor on the server; never accept roles or tenant identity from the client.
- Keep app-wide roles, permission names, role mappings, and generic guards under `src/server/authorization`.
- Keep ownership, tenant, subscription, and resource-state policies inside the owning feature.
- Prefer business permissions such as `projects:update` over scattered `role === 'admin'` checks.
- Deny by default.
- Authorize every protected Server Action, Route Handler, server read, and system workflow.
- Treat hidden/disabled UI as UX only, never as the security boundary.
- Route groups and middleware may gate access coarsely but must not be the only authorization layer.
- Use application authorization and Supabase RLS together.
- Restrict service-role/admin clients to narrow, audited, server-only flows.
- Never publicly cache current-user permissions, memberships, or resource policy results.
- Add positive and negative tests for role mappings, feature policies, integration boundaries, and RLS.
