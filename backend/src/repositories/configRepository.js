const { pool } = require('../config/db');

/**
 * Execute lightweight SELECT 1 query to verify MySQL pool health.
 * @returns {Promise<{ ok: number }>}
 */
async function ping() {
  const [rows] = await pool.execute('SELECT 1 AS ok');
  return rows[0] ? { ok: Number(rows[0].ok) } : { ok: 0 };
}

/**
 * Find an application config entry by its unique key.
 * @param {string} configKey
 * @returns {Promise<{ configKey: string, configValue: string } | null>}
 */
async function findByKey(configKey) {
  const [rows] = await pool.execute(
    'SELECT config_key, config_value FROM app_configs WHERE config_key = ? LIMIT 1',
    [configKey]
  );

  if (rows.length === 0) {
    return null;
  }

  const row = rows[0];
  return {
    configKey: row.config_key,
    configValue: row.config_value,
  };
}

module.exports = {
  ping,
  findByKey,
};
