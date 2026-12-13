
---
trigger: always_on
---

# Coding Standards

## TypeScript
- Use strict TypeScript.
- Avoid using `any`.
- Define interfaces and types for database records.
- Use descriptive variable and function names.
- Keep components small and reusable.

## Next.js
- Prefer Server Components.
- Use Client Components only when necessary.
- Keep database operations server-side.
- Use Server Actions and Route Handlers appropriately.

## Database
- Use PostgreSQL with native SQL.
- Use the pg package.
- Write parameterized SQL queries.
- Keep SQL queries in dedicated database or repository modules.
- Never execute SQL directly inside UI components.
- Never expose database credentials to the client.

## Code Quality
- Avoid unnecessary useEffect hooks.
- Avoid duplicated code.
- Use consistent naming conventions.
- Handle errors explicitly.
- Do not ignore TypeScript or ESLint errors.
- Run linting and type checking after significant changes.
- Do not modify unrelated files.
- Do not install unnecessary dependencies.
