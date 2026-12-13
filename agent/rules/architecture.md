
---
trigger: always_on
---

# Architecture Rules

- Use Next.js App Router.
- Follow a feature-oriented and maintainable folder structure.
- Separate UI, business logic, database access, and validation.
- Keep shared components inside src/components.
- Keep reusable utilities inside src/lib.
- Organize feature-specific components and logic by module.
- Avoid unnecessary abstraction and overengineering.
- Prefer server-side data fetching.
- Use Server Actions for suitable form mutations and Route Handlers for API endpoints.
- Keep database access on the server.
- Use a centralized PostgreSQL connection pool.
- Keep SQL queries separate from UI components.
- Never expose database credentials to the client.
- Never use Prisma or another ORM.
- Document important architectural decisions.
