
---
trigger: always_on
---

# Backend and Database Rules

## Database
- Use PostgreSQL as the database.
- Use native SQL queries for all database operations.
- Use the `pg` (node-postgres) package.
- Do not use Prisma, Drizzle, Sequelize, TypeORM, or any ORM.
- Use a PostgreSQL connection pool.
- Store database connection configuration in environment variables.
- Keep database access inside server-side modules.

## SQL Standards
- Write clean, readable, maintainable SQL.
- Use parameterized queries ($1, $2, etc.).
- Never concatenate user input into SQL strings.
- Use proper primary keys and foreign keys.
- Define appropriate indexes.
- Use CHECK, UNIQUE, and NOT NULL constraints where appropriate.
- Use database transactions for related operations.
- Use NUMERIC for monetary values.
- Use TIMESTAMP or TIMESTAMPTZ consistently.
- Use migrations or version-controlled SQL schema scripts.

## Authentication and Authorization
- Use Auth.js for authentication.
- Implement server-side role-based authorization.
- Hash passwords securely.
- Protect sensitive patient records.
- Verify user permissions before every sensitive database operation.

## Validation
- Use Zod to validate inputs.
- Validate form data on the server.
- Never trust client-submitted IDs or role information.

## Error Handling
- Handle database errors properly.
- Return meaningful error messages.
- Do not expose internal database errors to users.
- Handle transaction failures with appropriate rollback.
