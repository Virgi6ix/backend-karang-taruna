const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { withTransaction } = require('../config/db');
const AppError = require('../utils/AppError');
const userRepository = require('../repositories/userRepository');
const anggotaRepository = require('../repositories/anggotaRepository');

/**
 * Authenticate user with email and password and issue JWT Bearer token.
 * @param {{ email: string, password: string }} credentials
 */
async function login({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findByEmail(normalizedEmail);

  if (!user) {
    throw new AppError('Email atau kata sandi salah', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Email atau kata sandi salah', 401);
  }

  if (!user.isActive) {
    throw new AppError('Akun Anda belum aktif dan sedang menunggu verifikasi admin', 403);
  }

  const token = jwt.sign(
    {
      id: user.id,
      role: user.role,
      anggotaId: user.anggotaId,
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );

  return {
    token,
    user: {
      id: user.id,
      nama: user.nama,
      email: user.email,
      role: user.role,
      anggotaId: user.anggotaId,
      dusun: user.dusun,
    },
  };
}

/**
 * Register a new member atomically (creates pending anggota + inactive user account).
 * @param {Record<string, string>} payload
 */
async function register(payload) {
  const normalizedEmail = payload.email.trim().toLowerCase();
  const normalizedNik = payload.nik.trim();
  const normalizedNama = payload.nama.trim();
  const normalizedHp = payload.hp.trim();
  const normalizedDusun = payload.dusun.trim();

  const passwordHash = await bcrypt.hash(payload.password, 10);

  return withTransaction(async (connection) => {
    const nikExists = await anggotaRepository.existsByNik(normalizedNik, connection);
    if (nikExists) {
      throw new AppError('Validasi gagal pada input yang dikirim', 409, {
        errors: {
          nik: 'NIK sudah terdaftar dalam sistem',
        },
      });
    }

    const emailExists = await userRepository.existsByEmail(normalizedEmail, connection);
    if (emailExists) {
      throw new AppError('Validasi gagal pada input yang dikirim', 409, {
        errors: {
          email: 'Email sudah terdaftar dalam sistem',
        },
      });
    }

    const anggotaId = await anggotaRepository.getNextId(connection);
    const userId = await userRepository.getNextId(connection);

    const createdAnggota = await anggotaRepository.create(
      {
        id: anggotaId,
        nik: normalizedNik,
        nama: normalizedNama,
        email: normalizedEmail,
        tempatLahir: payload.tempatLahir ? payload.tempatLahir.trim() : 'Bogor',
        tglLahir: payload.tglLahir ? payload.tglLahir.trim() : '2000-01-01',
        jk: payload.jk ? payload.jk.trim() : 'L',
        dusun: normalizedDusun,
        rt: payload.rt ? payload.rt.trim() : '01',
        rw: payload.rw ? payload.rw.trim() : '01',
        hp: normalizedHp,
        pendidikan: payload.pendidikan ? payload.pendidikan.trim() : 'SMA/SMK',
        pekerjaan: payload.pekerjaan ? payload.pekerjaan.trim() : null,
        status: 'menunggu',
        tglGabung: null,
        fotoUrl: null,
      },
      connection
    );

    await userRepository.create(
      {
        id: userId,
        anggotaId: createdAnggota.id,
        nama: normalizedNama,
        email: normalizedEmail,
        passwordHash,
        role: 'anggota',
        dusun: normalizedDusun,
        isActive: false,
      },
      connection
    );

    return {
      id: createdAnggota.id,
      nama: createdAnggota.nama,
      status: createdAnggota.status,
    };
  });
}

/**
 * Retrieve authenticated user profile and linked anggota details (if any).
 * @param {{ id: string }} currentUser
 */
async function getProfile(currentUser) {
  const user = await userRepository.findById(currentUser.id);
  if (!user) {
    throw new AppError('Pengguna tidak ditemukan', 404);
  }

  let anggota = null;
  if (user.anggotaId) {
    anggota = await anggotaRepository.findById(user.anggotaId);
  }

  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role,
    anggotaId: user.anggotaId,
    dusun: user.dusun,
    anggota,
  };
}

/**
 * Update authenticated user's password after verifying old password.
 * @param {string} userId
 * @param {{ oldPassword: string, newPassword: string }} payload
 */
async function changePassword(userId, { oldPassword, newPassword }) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new AppError('Pengguna tidak ditemukan', 404);
  }

  const isOldValid = await bcrypt.compare(oldPassword, user.passwordHash);
  if (!isOldValid) {
    throw new AppError('Kata sandi lama tidak sesuai', 400);
  }

  const newHash = await bcrypt.hash(newPassword, 10);
  await userRepository.updatePassword(userId, newHash);
}

/**
 * Simulate password recovery instruction response (non-goal email gateway).
 * @param {{ email: string }} payload
 */
async function forgotPassword({ email }) {
  return {
    email: email.trim().toLowerCase(),
    simulated: true,
  };
}

module.exports = {
  login,
  register,
  getProfile,
  changePassword,
  forgotPassword,
};
