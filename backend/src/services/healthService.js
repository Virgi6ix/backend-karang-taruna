const configRepository = require('../repositories/configRepository');

/**
 * Retrieve backend and MySQL connectivity health status along with demo mode config.
 * @returns {Promise<{ status: string, database: string, demoMode: boolean, timestamp: string }>}
 */
async function getHealthStatus() {
  const pingResult = await configRepository.ping();
  const demoConfig = await configRepository.findByKey('demo_mode_enabled');

  return {
    status: 'UP',
    database: pingResult.ok === 1 ? 'CONNECTED' : 'DISCONNECTED',
    demoMode: demoConfig ? demoConfig.configValue === 'true' : false,
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  getHealthStatus,
};
