const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NIK_REGEX = /^\d{16}$/;
const HP_REGEX = /^(?:\+62|62|0)8[1-9][0-9]{6,11}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

const DUSUN_VALUES = ['Dusun 1', 'Dusun 2', 'Dusun 3', 'Dusun 4'];
const JK_VALUES = ['L', 'P'];
const PENDIDIKAN_VALUES = ['SD', 'SMP', 'SMA/SMK', 'D3', 'S1'];
const STATUS_ANGGOTA_VALUES = ['aktif', 'nonaktif', 'alumni', 'menunggu'];
const USER_ROLE_VALUES = ['admin', 'anggota'];
const JENIS_KEGIATAN_VALUES = [
  'Sosial',
  'Olahraga',
  'Seni & Budaya',
  'Pendidikan',
  'Lingkungan',
  'Rapat',
  'Keagamaan',
];
const STATUS_KEGIATAN_VALUES = ['direncanakan', 'berlangsung', 'selesai', 'dibatalkan'];
const STATUS_HADIR_VALUES = ['hadir', 'izin', 'sakit', 'alpa'];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_REGEX.test(value.trim());
}

function isValidNik(value) {
  return typeof value === 'string' && NIK_REGEX.test(value.trim());
}

function isValidHp(value) {
  return typeof value === 'string' && HP_REGEX.test(value.trim());
}

function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value.trim())) {
    return false;
  }
  const date = new Date(`${value.trim()}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value.trim();
}

function isValidTimeString(value) {
  return typeof value === 'string' && TIME_REGEX.test(value.trim());
}

module.exports = {
  EMAIL_REGEX,
  NIK_REGEX,
  HP_REGEX,
  DATE_REGEX,
  TIME_REGEX,
  DUSUN_VALUES,
  JK_VALUES,
  PENDIDIKAN_VALUES,
  STATUS_ANGGOTA_VALUES,
  USER_ROLE_VALUES,
  JENIS_KEGIATAN_VALUES,
  STATUS_KEGIATAN_VALUES,
  STATUS_HADIR_VALUES,
  isNonEmptyString,
  isValidEmail,
  isValidNik,
  isValidHp,
  isValidDateString,
  isValidTimeString,
};
