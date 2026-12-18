const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');

async function seedDatabase() {
  const sqlFilePath = path.resolve(__dirname, '../../../sot_backend/database/demoData.sql');
  if (!fs.existsSync(sqlFilePath)) {
    throw new Error(`Seed SQL file not found at: ${sqlFilePath}`);
  }

  const sql = fs.readFileSync(sqlFilePath, 'utf8');
  let connection;

  try {
    connection = await mysql.createConnection({
      host: env.db.host,
      port: env.db.port,
      user: env.db.user,
      password: env.db.password,
      multipleStatements: true,
      charset: 'utf8mb4',
    });

    await connection.query(sql);
    console.log(`[DB Seed] Successfully executed ${path.basename(sqlFilePath)} on ${env.db.host}:${env.db.port}/${env.db.name}`);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

seedDatabase().catch((error) => {
  console.error('[DB Seed] Failed:', error.message);
  process.exitCode = 1;
});
