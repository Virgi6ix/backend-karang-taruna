const fs = require('fs');
const path = require('path');
const { withTransaction } = require('../config/db');

function extractSeedInsertStatements() {
  const sqlFilePath = path.resolve(__dirname, '../../../sot_backend/database/demoData.sql');
  const rawSql = fs.readFileSync(sqlFilePath, 'utf8');
  const marker = '-- SEED DATA';
  const markerIndex = rawSql.indexOf(marker);
  if (markerIndex === -1) {
    throw new Error('Marker SEED DATA tidak ditemukan pada demoData.sql');
  }

  const seedSection = rawSql.slice(markerIndex + marker.length);
  const cleanedLines = seedSection
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n');

  return cleanedLines
    .split(';')
    .map((stmt) => stmt.trim())
    .filter((stmt) => stmt.length > 0 && /^INSERT\s+INTO\s+/i.test(stmt));
}

/**
 * Atomically wipe operational/domain tables in reverse FK order and restore official seed data.
 */
async function resetDemoData() {
  const insertStatements = extractSeedInsertStatements();

  const deleteOrder = [
    'DELETE FROM galeri',
    'DELETE FROM pengumuman',
    'DELETE FROM absensi',
    'DELETE FROM kegiatan_dokumentasi',
    'DELETE FROM kegiatan_peserta',
    'DELETE FROM kegiatan',
    'DELETE FROM pengurus',
    'DELETE FROM users',
    'DELETE FROM anggota',
    'DELETE FROM periode',
    'DELETE FROM app_configs',
  ];

  return withTransaction(async (connection) => {
    for (const deleteSql of deleteOrder) {
      await connection.execute(deleteSql);
    }

    for (const insertSql of insertStatements) {
      await connection.query(insertSql);
    }

    return {
      tablesRestored: deleteOrder.length,
      insertStatementsExecuted: insertStatements.length,
    };
  });
}

module.exports = {
  resetDemoData,
};
