const { getPool } = require("../config/database");

/**
 * Executes a parameterized SQL query using the shared PostgreSQL pool.
 * @param {string} text
 * @param {readonly unknown[]} params
 */
async function query(text, params = []) {
  const pool = getPool();
  return pool.query(text, [...params]);
}

module.exports = { query };
