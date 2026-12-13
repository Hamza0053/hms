
# Hospital Management System (HMS)

## 1. Project Overview
We are developing a web-based Hospital Management System as a 5th-semester BSCS university project.

The application will manage hospital operations through a centralized platform.

This is a normal semester project, not a commercial enterprise-level hospital ERP. Keep the implementation practical, understandable, maintainable, and easy to demonstrate.

## 2. Technology Stack
- Framework: Next.js (App Router)
- Language: TypeScript
- Styling: Tailwind CSS
- UI Components: shadcn/ui
- Database: PostgreSQL
- Database Queries: Native SQL
- Authentication: Auth.js
- Validation: Zod
- Charts: Recharts
- Icons: Lucide React
- Version Control: Git and GitHub

IMPORTANT:
- Do not use Prisma.
- Do not use Drizzle ORM or any other ORM.
- Use PostgreSQL with direct SQL queries.
- Use the `pg` package (node-postgres) for database connectivity.
- Use parameterized SQL queries for database operations.

## 3. Main Modules
1. Authentication and User Management
2. Admin Dashboard
3. Patient Management
4. Doctor Management
5. Appointment Management
6. Medical Records and Prescriptions
7. Billing and Payments
8. Reports and Analytics

IMPORTANT:
- Do not implement Laboratory Management.
- Do not add unnecessary enterprise-level features.
- Do not introduce AI diagnosis or unrelated features.
- Keep the application within the agreed semester project scope.

## 4. User Roles
The system has four main roles:

- Admin: Full system access and management.
- Receptionist: Patient registration and appointment management.
- Doctor: Assigned appointments, patient medical records, diagnoses, and prescriptions.
- Patient: Own profile, appointments, prescriptions, medical history, and bills.

Implement role-based access control on the server, not just by hiding frontend navigation.

## 5. Development Principles
- Use Next.js App Router.
- Prefer Server Components by default.
- Use Client Components only when interactivity requires them.
- Use Server Actions or Route Handlers where appropriate.
- Keep business logic separate from UI components.
- Use reusable components.
- Use strict TypeScript.
- Validate external input with Zod.
- Use native PostgreSQL SQL queries.
- Use connection pooling through the `pg` package.
- Never expose database credentials or secrets to the client.
- Never hardcode authentication credentials.
- Use proper error handling and loading states.

## 6. Database Requirements
- Use PostgreSQL as the primary database.
- Write SQL queries manually.
- Use the `pg` package for database connectivity.
- Do not use Prisma, Drizzle, Sequelize, TypeORM, or other ORMs.
- Keep SQL queries in a centralized database layer.
- Use parameterized queries to prevent SQL injection.
- Design normalized relational database tables.
- Use proper primary keys and foreign keys.
- Define appropriate database relationships.
- Use constraints for data integrity.
- Use transactions for operations involving multiple related records.
- Prevent duplicate appointments for the same doctor and time slot.
- Use appropriate decimal/numeric types for monetary values.
- Add created_at and updated_at timestamps where appropriate.

## 7. Security Requirements
- Hash passwords securely using bcrypt or Argon2.
- Protect private routes.
- Enforce role-based authorization on server operations.
- Validate all user inputs.
- Protect patient medical information.
- Never trust user-supplied role IDs or patient IDs without authorization checks.
- Keep secrets inside environment variables.
- Never concatenate user input directly into SQL queries.

## 8. UI/UX Requirements
- Build a modern, clean hospital management dashboard.
- Use a consistent design system.
- Use responsive layouts for desktop, tablet, and mobile.
- Use shadcn/ui components where appropriate.
- Include tables, search, filters, pagination, and forms.
- Provide empty states, loading states, and error messages.
- Use confirmation dialogs for destructive actions.
- Use consistent typography, spacing, colors, and icons.

## 9. Agent Working Rules
- Before implementing a module, inspect the existing project structure.
- Understand existing code before modifying it.
- Do not rewrite working code unnecessarily.
- Do not install dependencies without a valid reason.
- Do not create duplicate components or utilities.
- Do not use mock data in production functionality.
- Clearly identify temporary mock data.
- Keep documentation updated when architecture changes.
- Run TypeScript checks and relevant tests after implementation.
- Fix errors introduced by your changes.

## 10. Development Workflow
1. Project setup and configuration.
2. PostgreSQL connection and SQL database setup.
3. Database schema and initial SQL scripts.
4. Authentication and authorization.
5. Dashboard layout and navigation.
6. Patient management.
7. Doctor management.
8. Appointment management.
9. Medical records and prescriptions.
10. Billing and payments.
11. Reports and analytics.
12. Testing and final polishing.

## 11. Important Instruction
Do not start implementing the entire application in one step.

Work module by module. First analyze requirements, propose the implementation plan, and wait for approval before making significant architectural changes.

Always prioritize correctness, simplicity, maintainability, and a working application over unnecessary complexity.



We will use separate local and production database environments.

LOCAL DEVELOPMENT:
- Next.js runs on localhost:3000.
- PostgreSQL runs locally on the developer's machine.
- Local database name: hospital_db.
- Connection string is stored in .env.local.

PRODUCTION:
- Next.js application is deployed on Vercel.
- PostgreSQL database is hosted on Neon.
- Production DATABASE_URL is configured in Vercel environment variables.

IMPLEMENTATION REQUIREMENTS:

1. Use the same database schema and SQL queries for both environments.
2. Use process.env.DATABASE_URL for database connectivity.
3. Never hardcode database credentials.
4. Keep database connection logic centralized.
5. Use the pg package.
6. Use parameterized SQL queries.
7. Keep database access server-side only.
8. Maintain SQL migrations in the database/migrations directory.
9. Maintain schema.sql and seed.sql.
10. Never automatically seed production with development data.
11. Never run destructive database migrations automatically during application startup.
12. Support separate development, preview, and production configurations.
13. Ensure compatibility with Vercel serverless deployment.
14. Use Neon pooled connections for production application queries.

The application must work locally without requiring a Neon account or internet database connection.

Do not introduce Prisma or any ORM.


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
