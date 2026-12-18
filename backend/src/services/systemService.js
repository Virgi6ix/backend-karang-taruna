const AppError = require('../utils/AppError');
const configRepository = require('../repositories/configRepository');
const systemRepository = require('../repositories/systemRepository');

async function resetDemo() {
  const demoConfig = await configRepository.findByKey('demo_mode_enabled');
  if (!demoConfig || demoConfig.configValue !== 'true') {
    throw new AppError('Fitur reset data demo sedang dinonaktifkan oleh sistem', 403);
  }

  const result = await systemRepository.resetDemoData();
  return {
    reset: true,
    ...result,
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  resetDemo,
};
