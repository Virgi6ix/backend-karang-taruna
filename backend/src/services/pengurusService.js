const AppError = require('../utils/AppError');
const pengurusRepository = require('../repositories/pengurusRepository');
const anggotaRepository = require('../repositories/anggotaRepository');

async function listPeriode() {
  return pengurusRepository.findAllPeriode();
}

async function listPengurus(periodeId) {
  const periode = periodeId
    ? await pengurusRepository.findPeriodeById(periodeId)
    : await pengurusRepository.findActivePeriode();

  if (!periode) {
    throw new AppError('Periode kepengurusan tidak ditemukan', 404);
  }

  const items = await pengurusRepository.findByPeriodeId(periode.id);
  return { periode, items };
}

async function updatePengurus(id, { anggotaId }) {
  const existing = await pengurusRepository.findById(id);
  if (!existing) {
    throw new AppError('Slot jabatan pengurus tidak ditemukan', 404);
  }

  let normalizedAnggotaId = null;
  if (anggotaId !== null && anggotaId !== undefined && String(anggotaId).trim() !== '') {
    normalizedAnggotaId = String(anggotaId).trim();
    const anggota = await anggotaRepository.findById(normalizedAnggotaId);
    if (!anggota) {
      throw new AppError('Anggota yang ditugaskan tidak ditemukan', 404);
    }
  }

  return pengurusRepository.updateAnggota(id, normalizedAnggotaId);
}

module.exports = {
  listPeriode,
  listPengurus,
  updatePengurus,
};
