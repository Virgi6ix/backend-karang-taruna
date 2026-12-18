const { pool } = require('../config/db');

function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    anggotaId: row.anggota_id,
    nama: row.nama,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.user_role,
    dusun: row.dusun,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function findByEmail(email, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT id, anggota_id, nama, email, password_hash, user_role, dusun, is_active, created_at, updated_at
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [email]
  );
  return mapUserRow(rows[0]);
}

async function findById(id, connection = pool) {
  const [rows] = await connection.execute(
    `SELECT id, anggota_id, nama, email, password_hash, user_role, dusun, is_active, created_at, updated_at
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return mapUserRow(rows[0]);
}

async function existsByEmail(email, connection = pool) {
  const [rows] = await connection.execute(
    'SELECT 1 AS found FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows.length > 0;
}

async function getNextId(connection) {
  const [rows] = await connection.execute(
    `SELECT id
     FROM users
     WHERE id REGEXP '^u[0-9]+$'
     ORDER BY CAST(SUBSTRING(id, 2) AS UNSIGNED) DESC
     LIMIT 1
     FOR UPDATE`
  );

  if (rows.length === 0) {
    return 'u001';
  }

  const currentNum = Number.parseInt(rows[0].id.slice(1), 10);
  const nextNum = currentNum + 1;
  return `u${String(nextNum).padStart(3, '0')}`;
}

async function create(user, connection = pool) {
  await connection.execute(
    `INSERT INTO users (id, anggota_id, nama, email, password_hash, user_role, dusun, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.id,
      user.anggotaId ?? null,
      user.nama,
      user.email,
      user.passwordHash,
      user.role || 'anggota',
      user.dusun,
      user.isActive ? 1 : 0,
    ]
  );
  return findById(user.id, connection);
}

async function updatePassword(userId, passwordHash, connection = pool) {
  const [result] = await connection.execute(
    'UPDATE users SET password_hash = ? WHERE id = ?',
    [passwordHash, userId]
  );
  return result.affectedRows > 0;
}

async function activateByAnggotaId(anggotaId, connection = pool) {
  const [result] = await connection.execute(
    'UPDATE users SET is_active = 1 WHERE anggota_id = ?',
    [anggotaId]
  );
  return result.affectedRows;
}

async function deleteByAnggotaId(anggotaId, connection = pool) {
  const [result] = await connection.execute(
    "DELETE FROM users WHERE anggota_id = ? AND user_role = 'anggota'",
    [anggotaId]
  );
  return result.affectedRows;
}

module.exports = {
  findByEmail,
  findById,
  existsByEmail,
  getNextId,
  create,
  updatePassword,
  activateByAnggotaId,
  deleteByAnggotaId,
};
