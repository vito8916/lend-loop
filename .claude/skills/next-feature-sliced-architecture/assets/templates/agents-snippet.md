# Architecture conventions

This repository follows a Next.js feature-based vertical slice architecture.

## Structure

- `src/app`: routing, layouts, loading/error states, route handlers, metadata composition.
- `src/features`: business capabilities. Each feature owns its UI, actions, schemas, data access, domain logic, policies, hooks, and types.
- `src/shared`: feature-agnostic UI primitives, generic hooks, formatting utilities, and common types.
- `src/server`: backend-only infrastructure such as DB clients, auth helpers, authorization primitives, email, storage, payments, and Supabase clients.
- `src/config`: app-wide configuration.

## Rules

- Prefer Server Components by default.
- Use Client Components only for browser interactivity.
- Keep route files thin; compose feature components from `src/features`.
- Do not import from `features` inside `shared`.
- Do not import server-only code into Client Components.
- Treat authenticated/session-based data as dynamic and private.
- Only cache public/user-independent data.
- Do not move code to `shared` unless reuse is real.

## Authorization

- Separate authentication from authorization.
- Resolve the current actor, roles, memberships, and tenant IDs from trusted server-side data.
- Define broad roles and permissions under `src/server/authorization`.
- Put ownership, tenant, subscription, and resource-state policies in `src/features/<feature>/authorization`.
- Deny by default.
- Authorize every protected Server Action, Route Handler, server read, and system workflow.
- UI checks are UX only; repeat authorization on the server.
- Never trust role, user ID, owner ID, organization ID, or permission values from the client.
- Keep Supabase RLS enabled and restrict service-role clients to narrow server-only flows.
- Do not publicly cache actor-specific permissions or resource authorization decisions.
