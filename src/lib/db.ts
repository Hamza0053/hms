import { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";

declare global {
  var __hmsPgPool: Pool | undefined;
}

function getDatabaseUrl(): string {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL environment variable is not set. Configure it in .env.local for local development or in Vercel environment variables for production."
    );
  }
  return connectionString;
}

function createPool(): Pool {
  const connectionString = getDatabaseUrl();
  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");

  return new Pool({
    connectionString,
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });
}

/**
 * Returns the shared PostgreSQL connection pool.
 * Reuses a global instance in development to prevent connection exhaustion across HMR reloads.
 */
export function getPool(): Pool {
  if (!globalThis.__hmsPgPool) {
    globalThis.__hmsPgPool = createPool();
  }
  return globalThis.__hmsPgPool;
}

/**
 * Executes a parameterized SQL query using the shared connection pool.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: readonly unknown[] = []
): Promise<QueryResult<T>> {
  const pool = getPool();
  return pool.query<T>(text, [...params]);
}

/**
 * Runs a callback inside a PostgreSQL transaction with automatic commit/rollback.
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
