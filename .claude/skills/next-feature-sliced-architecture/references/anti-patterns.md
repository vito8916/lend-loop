# Anti-patterns

## 1. Technical-layer architecture for a growing product

```txt
components/
hooks/
services/
types/
utils/
```

This spreads each feature across the entire codebase.

## 2. App folder as the whole app

Putting every component, action, schema, and domain rule under route folders couples business logic to URLs.

## 3. Shared as dumping ground

If `shared` knows about billing, projects, users, subscriptions, roles, or tenant business rules, it is not shared.

## 4. Whole-page Client Components

A page should not become client-side just because one nested component needs `useState`.

## 5. Hidden server/client boundary through barrels

Large `index.ts` files can accidentally allow Client Components to import server-only code.

## 6. Feature-to-feature spaghetti

When every feature imports every other feature, vertical slicing becomes cosmetic.

## 7. Public caching of private data

Never publicly cache authenticated, session-based, cookie-based, user-specific, membership, or resource-authorization data.

## 8. Authentication treated as authorization

A valid session does not automatically grant access to every resource or mutation.

## 9. UI-only authorization

Hiding an admin button, redirecting in a Client Component, or disabling a form does not protect the Server Action or API.

## 10. Middleware as the only guard

Middleware and protected layouts can provide coarse gating, but they do not replace operation-level authorization.

## 11. Client-provided identity or role

Never trust `userId`, `role`, `permission`, `organizationId`, or `ownerId` from form data, URL parameters, local state, or request bodies without server-side resolution and policy checks.

## 12. Scattered direct role comparisons

Repeated `role === 'admin'` checks create inconsistent policy. Prefer centralized permission mappings and feature-owned contextual policies.

## 13. Global authorization dumping ground

Do not move every resource rule into `server/authorization`. Global primitives own roles and permission checks; the feature owns its resource policies.

## 14. RBAC without tenant or ownership context

A role may grant a broad capability but still must not permit cross-tenant or unrelated-resource access.

## 15. RLS bypass as a convenience

Using a Supabase service-role client in normal user actions bypasses the final data boundary and hides policy problems.

## 16. Publicly cached authorization decisions

Current actor, membership, subscription, tenant, and resource policy results must not be shared across users through public caching.
