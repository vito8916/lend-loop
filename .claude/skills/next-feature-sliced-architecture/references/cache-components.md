# Cache Components and caching guidance

## Main rule

Separate public cacheable data from authenticated private data.

## Cacheable candidates

- public marketing content
- public plans/pricing
- public CMS data
- external public APIs with acceptable staleness
- static reference data
- non-user-specific feature flags

## Not cacheable as public data

- dashboard data scoped to a logged-in user
- Supabase queries that depend on cookies/session
- user profile data
- subscription state for the current user
- permissions derived from the current session
- private reports

## Decision tree

```txt
Does this data depend on cookies, headers, auth, or current user?
  yes -> dynamic/private read; avoid public cache
  no  -> consider cache/revalidate/tag strategy
```

## Mutation rule

When a mutation changes cacheable data, revalidate intentionally using the narrowest path/tag possible.
