const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  dateStrings: ['DATE'],
});

/**
 * Verify database connectivity using a lightweight parameterized-compatible ping query.
 * @returns {Promise<{ ok: number }>}
 */
async function pingDatabase() {
  const [rows] = await pool.execute('SELECT 1 AS ok');
  return rows[0];
}

/**
 * Execute multiple database operations atomically within a MySQL transaction.
 * @template T
 * @param {(connection: import('mysql2/promise').PoolConnection) => Promise<T>} callback
 * @returns {Promise<T>}
 */
async function withTransaction(callback) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      console.error('[DB] Transaction rollback failed:', rollbackError.message);
    }
    throw error;
  } finally {
    connection.release();
  }
}

/**
 * Gracefully close all connections in the pool.
 */
async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  pingDatabase,
  withTransaction,
  closePool,
};
