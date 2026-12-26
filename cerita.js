/* Menghubungkan setiap langkah panduan dengan gambarnya. Urutan gambar = urutan langkah. */
/* Akhiran _u = tampilan seluruh badan, dari kepala sampai kaki. */
const GAMBAR_TIPS = {
  0: ['kulit_u', 'perisai', 'buaian_u', 'jam24', 'popokBasah'], 1: ['susu_u', 'sendawaBahu', 'jam', 'kuning', 'tidur'], 3: ['timbang', 'susu', 'popokBasah', 'pusat'],
  7: ['timbang', 'siangMalam', 'tengkurap', 'lap', 'dukung_u'], 14: ['tinja', 'kuning', 'dukung', 'rewel'], 21: ['perisai', 'ibu', 'telepon', 'jeda_u'],
  28: ['timbang', 'tinja', 'suhu', 'bicara'], 35: ['rewel', 'bahuTegak_u', 'kartu', 'tengkurap'], 42: ['tengkurap', 'perisai', 'main'], 49: ['kartu', 'perisai', 'bicara'],
  56: ['perisai', 'kartu', 'suhu'], 63: ['main', 'tengkurap', 'bicara'], 70: ['kartu', 'kosong', 'timbang'], 77: ['guling', 'tidur', 'perisai'], 84: ['sudut45', 'keluarga', 'perisai'], 92: ['kartu', 'perisai', 'tidur']
};
const GAMBAR_HAMIL = {42: ['hamil_u', 'kuning', 'kartu', 'keluarga_u'], 28: ['sekamar', 'kosong', 'rumah', 'suhu'], 14: ['hamil', 'tekanDada_u', 'telepon_u', 'keluarga']};
const GAMBAR_CARA = [
  ['cuci', 'angkat', 'buaian_u', 'bahu_u', 'letak_u', 'gendongBiru', 'gendongKain_u', 'gelasPanas'], ['lapar', 'susu_u', 'susu', 'jam', 'jam', 'jamCatat', 'siangMalam'],
  ['susu', 'sendawaBahu', 'dudukSendawa_u', 'telungkupSendawa_u', 'sendawaBahu', 'bahuTegak_u'], ['tidur', 'siangMalam', 'sekamar', 'siangMalam', 'telepon'],
  ['sendawaBahu', 'gendongBiru_u', 'tidur', 'rewel', 'siangMalam', 'rewel', 'letak', 'tolehTidur'], ['bedong1', 'bedong2', 'bedong3', 'bedongPinggul', 'bedongTangan', 'guling'],
  ['popokSiap', 'popokLap', 'popok', 'popokSiap', 'telepon', 'cuci'], ['sendawaBahu', 'popok', 'timbang', 'rewel', 'telepon'], ['cuci', 'guling', 'buaian_u', 'gelasPanas', 'tekanDada_u', 'dukung'],
  ['angkat', 'buaian_u', 'bahu_u', 'perut_u', 'pangkuan_u', 'kulit_u', 'gendongKain_u', 'bahuTegak_u', 'keluarga_u'], ['susu_u', 'susuSilang_u', 'susuKetiak_u', 'susuBaring_u', 'susu'],
  ['cuci', 'asip', 'asipHangat', 'asipTetes', 'lapar', 'bicara', 'sendawaBahu']
];
/* Urutan tampil di tab Panduan */
const URUTAN_CARA = [0, 9, 1, 10, 11, 2, 3, 4, 5, 6, 7, 8];
const GAMBAR_PANDUAN = [
  ['susu_u', 'jam', 'lapar', 'popokBasah'], ['asip', 'asip', 'asip', 'asip'], ['tidur', 'sekamar', 'kosong', 'letak_u', 'rumah'], ['jam24', 'lap', 'pusat', 'mandi'],
  ['kuning', 'susu', 'kuning', 'jam', 'kartu'], ['suhu', 'telepon_u', 'suhu', 'kartu'], ['popokSiap', 'bahuTegak_u', 'jeda_u', 'jeda'], ['bicara', 'bicara', 'tengkurap', 'main'], ['kartu', 'minum', 'dukung_u']
];
/* Gambar langkah darurat, urut dengan langkahnya */
const GAMBAR_DARURAT = {
  0: ['rewel', 'telepon', 'tepukPunggung_u', 'tepukPunggung', 'tekanPaha', 'tekanPaha_u', 'tekanDada_u'], 1: ['telepon_u', 'dagu_u', 'lihatNapas', 'napasBuatan', 'tekanDada_u', 'duaJempol', 'tekanDada', 'napasBuatan_u'],
  2: ['jamCatat', 'tidur', 'miring', 'miring', 'telepon', 'lihatNapas'], 3: ['telepon_u', 'bahuTegak_u', 'bahuTegak', 'tekanDada_u'], 4: ['suhu', 'telepon', 'tidur', 'susu_u'],
  5: ['popokSiap', 'kulitTopi', 'susu_u', 'suhu'], 6: ['miringLap', 'susu_u', 'popokBasah', 'telepon'], 7: ['telepon_u', 'keluarga', 'kompres', 'kompres', 'telepon', 'tidur'],
  8: ['air', 'air', 'kulit', 'kasaLuka'], 9: ['cuci', 'tekanKasa', 'pusat', 'kartu'], 10: ['telepon_u', 'telepon', 'bawaKemasan']
};
/* Pelajaran di antara hari khusus. c = cara merawat, g = panduan kesehatan, d = latihan darurat */
const URUTAN_LAHIR = ['c0', 'c1', 'c9', 'c10', 'c2', 'c6', 'c4', 'g2', 'g3', 'g6', 'g4', 'd0', 'g8', 'c5', 'c3', 'd1', 'c7', 'g5', 'c8', 'g7', 'd4', 'g1', 'c11', 'd2', 'd8', 'd3', 'd7', 'd5', 'd6', 'd9', 'd10'];
const URUTAN_HAMIL = ['c0', 'c9', 'c4', 'g2', 'c2', 'c6', 'd0', 'd1', 'c1', 'c10', 'g0', 'g3', 'g4', 'c5', 'g6', 'd4', 'c7', 'c8', 'd2', 'g8'];

function ceritaPelajaran(kode) {
  const i = Number(kode.slice(1));
  if (kode[0] === 'd') {
    const [judul, , langkah, jangan, pergi, sumber] = DARURAT[i];
    return {kode, judul: 'Latihan: ' + judul.charAt(0).toLowerCase() + judul.slice(1), sumber, darurat: true,
      layar: [...langkah.map((t, n) => [t, GAMBAR_DARURAT[i][n]]), ...jangan.map(t => [t, 'jangan']), [pergi, 'telepon']]};
  }
  const [judul, langkah, sumber] = (kode[0] === 'c' ? CARA : PANDUAN)[i], g = (kode[0] === 'c' ? GAMBAR_CARA : GAMBAR_PANDUAN)[i];
  return {kode, judul, sumber, layar: langkah.map((t, n) => [t, g[n]])};
}
const ceritaTips = x => ({kode: 't' + x[0], hari: x[0], judul: x[1], sumber: x[3], khusus: true, layar: x[2].map((t, n) => [t, (GAMBAR_TIPS[x[0]] || [])[n] || 'kartu'])});
const ceritaHamil = x => ({kode: 'p' + x[0], hari: -x[0], judul: x[1], sumber: x[3], khusus: true, layar: x[2].map((t, n) => [t, (GAMBAR_HAMIL[x[0]] || [])[n] || 'kartu'])});
function pelajaranHari(h) {
  const khusus = D.tips.map(x => x[0]), pakai = URUTAN_LAHIR.filter(k => h <= 28 || (k !== 'g3' && k !== 'g4'));
  let n = 0; for (let i = 0; i < h; i++) if (!khusus.includes(i)) n++;
  return ceritaPelajaran(pakai[n % pakai.length]);
}
/* Gambar sampul tiap cerita */
const SAMPUL = {c11: 'lapar', c9: 'perut', c10: 'susuSilang', c0: 'gendongBiru', c1: 'lapar', c2: 'sendawaBahu', c3: 'siangMalam', c4: 'tidur', c5: 'bedong2', c6: 'popok', c7: 'rewel', c8: 'letak', g2: 'kosong', g3: 'pusat', g6: 'jeda', g8: 'ibu', g0: 'susu', d0: 'tepukPunggung', d1: 'tekanDada', d2: 'miring', d8: 'air', d3: 'bahuTegak', d4: 'suhu', d5: 'kulitTopi', d6: 'miringLap', d7: 'kompres', d9: 'tekanKasa', d10: 'bawaKemasan',
  t1: 'susu', t7: 'dukung', t28: 'bicara', t49: 'perisai', t56: 'suhu', t70: 'kosong', t77: 'guling', t84: 'sudut45', t92: 'keluarga'};
const sampul = c => SAMPUL[c.kode] || c.layar[0][1];
