const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function parsePort(value, fallback) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid port configuration value: "${value}"`);
  }
  return parsed;
}

const nodeEnv = (process.env.NODE_ENV || 'development').trim();
const allowedEnvs = new Set(['development', 'test', 'production']);
if (!allowedEnvs.has(nodeEnv)) {
  throw new Error(`Invalid NODE_ENV "${nodeEnv}". Expected one of: development, test, production.`);
}

const jwtSecret = process.env.JWT_SECRET || 'dev_sip_karang_taruna_secret_key_change_in_production';
if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be explicitly set when NODE_ENV=production.');
}

const env = {
  port: parsePort(process.env.PORT, 5000),
  nodeEnv,
  isProduction: nodeEnv === 'production',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parsePort(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
    name: process.env.DB_NAME || 'sip_karang_taruna',
  },
  jwt: {
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};

module.exports = env;
