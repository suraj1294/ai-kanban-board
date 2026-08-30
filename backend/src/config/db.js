const { Pool } = require("pg");

const databaseUrl = process.env.DATABASE_URL;
const sslMode = databaseUrl ? new URL(databaseUrl).searchParams.get("sslmode") : null;
const shouldUseSsl =
  process.env.PGSSLMODE === "require" ||
  sslMode === "require" ||
  /\.neon\.tech/i.test(databaseUrl || "");

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: shouldUseSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err);
});

/**
 * Run a parameterized query against the pool.
 * @param {string} text SQL with $1, $2... placeholders
 * @param {Array} params
 */
const query = (text, params) => pool.query(text, params);

/**
 * Run a set of statements inside a single transaction.
 * @param {(client: import('pg').PoolClient) => Promise<any>} callback
 */
const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

module.exports = { pool, query, withTransaction };
