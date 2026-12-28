# Server Components and Client Components

## Default

Use Server Components by default in Next.js App Router.

## Use Client Components only when needed

A component needs `use client` when it uses:

- state or effects
- browser APIs
- event handlers
- client-side stores
- drag-and-drop
- complex interactive widgets

## Split components

Do not make an entire page a Client Component because one child component is interactive.

Good:

```txt
page.tsx                            -> Server Component
features/projects/project-list.tsx  -> Server Component
features/projects/create-form.tsx   -> Client Component
```

## Boundary rule

Client Components must not import:

- database clients
- server-only auth/session helpers
- files with `import 'server-only'`
- server action implementation internals
- private environment variables

## Recommended pattern

- Fetch data in a Server Component or feature data function.
- Pass serializable props to Client Components.
- Use Server Actions for mutations.
