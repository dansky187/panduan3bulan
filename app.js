/* Panduan Bayi 0-3 Bulan: halaman GitHub. Data ada di Google Spreadsheet lewat Apps Script. */
const simpan = {
  ambil(k, d) { try { return JSON.parse(localStorage.getItem('bayi90.' + k)) ?? d; } catch (e) { return d; } },
  taruh(k, v) { try { localStorage.setItem('bayi90.' + k, JSON.stringify(v)); } catch (e) {} }
};
const KOSONG = {profil: {}, tips: [], tipsHamil: [], agenda: [], cek: [], ibu: [], berat: [], minum: [], pesan: [], capaian: [], tandaBayi: {}, tandaIbu: {}, rencana: []};
let SERVER = null, daftar = {tahap: 'email', email: ''}, TAUT = null, D = KOSONG, tab = 'hari', siapa = 'bayi', hasil = null, sibuk = false, luring = false;
let dibaca = simpan.ambil('dibaca', []), diam = simpan.ambil('diam', false);

/* ---- sambungan ke Apps Script ---- */
const cekTaut = (a, k) => /^https:\/\/script\.google\.com\/[\w\/.-]+\/exec$/.test(a || '') && /^[\w-]{16,64}$/.test(k || '') ? {u: a, k} : null;
const cekServer = a => /^https:\/\/script\.google\.com\/[\w\/.-]+\/exec$/.test(a || '') ? a : null;
const pecah = s => { const q = new URLSearchParams(String(s).split('#')[1] || ''); return {taut: cekTaut(q.get('u'), q.get('k')), server: cekServer(q.get('u')), buka: q.get('buka')}; };
async function kirimKe(url, k, aksi, isi) {
  const batas = new AbortController(), w = setTimeout(() => batas.abort(), aksi === 'muat' ? 45000 : 150000);
  let teks;
  try { teks = await (await fetch(url, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({k, aksi, isi: isi || {}}), signal: batas.signal})).text(); }
  catch (e) { luring = true; throw new Error('Tidak tersambung ke database.' + (aksi === 'muat' || !k ? ' Periksa internet, lalu coba lagi.' : ' Periksa internet, buka ulang halaman, dan lihat apakah catatan sudah masuk sebelum mengisi lagi.')); }
  finally { clearTimeout(w); }
  let r; try { r = JSON.parse(teks); } catch (e) { throw new Error('Alamat Web app tidak menjawab dengan benar. Pastikan aksesnya "Anyone" dan versinya terbaru.'); }
  if (!r.ok) { const e = new Error(r.galat || 'Permintaan ditolak.'); e.sesi = r.sesi === true; throw e; }
  luring = false; return r.data;
}
async function server(aksi, isi) {
  try { const d = await kirimKe(TAUT.u, TAUT.k, aksi, isi); if (d && d.profil) simpan.taruh('data', d); return d; }
  catch (e) { if (e.sesi) { lepas(); tampil(); kabar(e.message); } throw e; }
}
function lepas() { matikanNotif(); titip(null); simpan.taruh('pesanDibaca', ''); TAUT = null; D = KOSONG; hasil = null; tab = 'hari'; simpan.taruh('taut', null); simpan.taruh('data', null); simpan.taruh('kalenderSiap', false); daftar = {tahap: 'email', email: ''}; }
function kabar(t) { $('#kabar').textContent = t; clearTimeout(kabar.w); kabar.w = setTimeout(() => $('#kabar').textContent = '', 3500); }

const $ = s => document.querySelector(s), HARI = 86400000;
const BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const u = t => { const a = t.split('-').map(Number); return Date.UTC(a[0], a[1]-1, a[2]); };
const beda = (a, b) => Math.round((u(b) - u(a)) / HARI);
const tgl = t => { if (!t) return '-'; const a = t.split('-').map(Number); return a[2] + ' ' + BULAN[a[1]-1] + ' ' + a[0]; };
const bisa = a => !Array.isArray(D.izin) || D.izin.includes(a);
const menunggu = () => !D.profil.tanggalLahir && !!D.profil.hpl;
const usia = () => beda(D.profil.tanggalLahir, D.hariIni);
function el(n, p, ...anak) {
  const e = document.createElement(n);
  for (const [k, v] of Object.entries(p || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...anak.flat().filter(x => x != null && x !== false));
  return e;
}
const p = (t, c) => el('p', {class: c}, t);
async function kirim(b, aksi, isi, pesan) {
  if (sibuk) return false;
  sibuk = true; const teks = b.textContent; b.disabled = true; b.textContent = 'Menyimpan...';
  const wadah = b.closest('dialog') || $('#isi'); wadah.querySelectorAll('.galat').forEach(x => x.remove());
  try { D = await server(aksi, isi); hasil = D.hasil; $('#dlg').close(); tampil(); kabar(pesan); return true; }
  catch (e) { b.disabled = false; b.textContent = teks; b.after(el('p', {class: 'galat', role: 'alert'}, e.message)); return false; }
  finally { sibuk = false; }
}
function buka(judul, ...isi) {
  $('#dlg').replaceChildren(el('h2', {style: 'margin-top:0'}, judul), ...isi.flat().filter(Boolean),
    el('button', {class: 'tombol kedua lebar', type: 'button', onclick: () => $('#dlg').close()}, 'Tutup'));
  $('#dlg').showModal();
}
const medan = (label, id, attr, ket) => el('label', {for: id}, label, ket ? el('span', {class: 'redup'}, ket) : null, el('input', Object.assign({id}, attr)));
const nilai = id => $('#' + id).value.trim();

function kartuHasil() {
  if (!hasil) return null;
  if (hasil.untuk === 'berat') return el('div', {class: 'hasil t0', role: 'status'}, hasil.pesan[0]);
  const judul = ['Tidak ada tanda bahaya yang Anda catat', 'Periksakan hari ini', 'Segera ke fasilitas kesehatan'][hasil.tingkat];
  return el('div', {class: 'hasil t' + hasil.tingkat, role: 'alert'}, el('h3', {}, judul), hasil.pesan.length ? el('ul', {}, hasil.pesan.map(x => el('li', {}, x))) : null,
    p(hasil.tingkat === 2 ? 'Jangan menunggu jadwal kunjungan. Bawa Buku KIA. Darurat medis: 119, bila tersedia di daerah Anda.'
      : hasil.tingkat === 1 ? 'Hubungi bidan, puskesmas, atau dokter. Bila memburuk, langsung berangkat.' : 'Ini bukan hasil pemeriksaan. Bila Anda tetap khawatir, periksakan.'),
    hasil.tingkat && hasil.untuk === 'bayi' ? el('div', {class: 'baris'}, el('button', {class: 'tombol kedua', onclick: () => bukaDarurat()}, 'Yang dilakukan sambil bersiap')) : null,
    hasil.tingkat && D.profil.telepon ? el('div', {class: 'baris'}, el('a', {class: 'tombol kedua', href: 'tel:' + D.profil.telepon}, 'Telepon ' + D.profil.telepon)) : null);
}

function formProfil() {
  const f = D.profil, ada = !!f.tanggalLahir;
  let belum = !ada;
  const saklar = (id, t) => el('label', {class: 'centang'}, el('input', {type: 'checkbox', id, checked: f[id] === 'ya'}), t);
  const b = el('button', {class: 'tombol lebar', type: 'button', onclick: () => {
    const d = {belumLahir: belum, hpl: nilai('hpl')};
    ['nama','tanggalLahir','jamLahir','beratLahir','telepon','jamAgenda','jamCek','jamTengkurap','jamIbu','jamTips'].forEach(k => d[k] = nilai(k));
    ['rutinCek','rutinTengkurap','rutinIbu','rutinTips','rutinEmail'].forEach(k => d[k] = $('#' + k) ? $('#' + k).checked ? 'ya' : 'tidak' : D.profil[k] || 'ya');
    kirim(b, 'profil', d, belum ? 'Perkiraan lahir tersimpan.' : 'Tersimpan. Jadwal masuk ke Google Calendar.');
  }}, '');
  const pilih = el('div', {class: 'pilih'}), sebelum = el('div', {}, medan('Perkiraan lahir (HPL)', 'hpl', {type: 'date', value: f.hpl}, 'Lihat di Buku KIA atau hasil USG'));
  const sesudah = el('div', {}, el('div', {class: 'dua'}, medan('Tanggal lahir', 'tanggalLahir', {type: 'date', value: f.tanggalLahir, max: D.hariIni}), medan('Jam lahir', 'jamLahir', {type: 'time', value: f.jamLahir})), medan('Berat lahir (gram)', 'beratLahir', {type: 'number', inputmode: 'numeric', value: f.beratLahir}));
  const atur = v => { belum = v; sebelum.hidden = !v; sesudah.hidden = v; rutin.hidden = v; b.textContent = v ? 'Simpan perkiraan lahir' : ada ? 'Simpan perubahan' : 'Buat jadwal 3 bulan';
    pilih.replaceChildren(...[[true, 'Belum lahir'], [false, 'Sudah lahir']].map(([x, t]) => el('button', {type: 'button', 'aria-pressed': String(x === v), onclick: () => atur(x)}, t))); };
  const rutin = el('div', {}, el('h2', {}, 'Pengingat Google Calendar'),
    medan('Jam agenda kunjungan', 'jamAgenda', {type: 'time', value: f.jamAgenda}, 'Diingatkan 1 hari dan 2 jam sebelumnya. Akta kelahiran: 28, 14, 7, 3, dan 1 hari sebelumnya.'),
    el('div', {class: 'kartu'}, saklar('rutinCek', 'Cek bayi: harian sampai usia 28 hari, lalu mingguan'), saklar('rutinTengkurap', 'Waktu tengkurap setiap hari'), saklar('rutinIbu', 'Tanya kabar ibu setiap minggu')),
    el('div', {class: 'dua'}, medan('Jam cek bayi', 'jamCek', {type: 'time', value: f.jamCek}), medan('Jam tengkurap', 'jamTengkurap', {type: 'time', value: f.jamTengkurap})),
    medan('Jam tanya kabar ibu', 'jamIbu', {type: 'time', value: f.jamIbu}));
  atur(belum);
  return el('div', {}, ada ? null : el('h2', {}, 'Mulai dari data bayi'), ada ? null : p('Jadwal kunjungan, imunisasi, dan pengingat disusun dari tanggal lahir.'), pilih,
    medan('Nama panggilan', 'nama', {value: f.nama, maxlength: 40, autocomplete: 'off'}), sebelum, sesudah,
    medan('Telepon dokter/bidan', 'telepon', {type: 'tel', value: f.telepon}), rutin,
    el('div', {class: 'kartu'}, saklar('rutinTips', 'Kirim tips per periode ke Google Calendar')), medan('Jam pengingat tips', 'jamTips', {type: 'time', value: f.jamTips}),
    D.akun ? el('div', {class: 'kartu'}, saklar('rutinEmail', 'Kirim email sehari sebelum jadwal kunjungan')) : null, b);
}

const keadaan = a => a.Status === 'Selesai' ? 'selesai' : a['Batas akhir'] < D.hariIni && a.Tanggal < D.hariIni ? 'lewat' : a.Tanggal <= D.hariIni || a['Batas awal'] <= D.hariIni ? 'kini' : 'nanti';
const urut = x => x.slice().sort((a, b) => (a.Tanggal + a.Jam).localeCompare(b.Tanggal + b.Jam));

function kartuAgenda(a) {
  const k = keadaan(a), L = {selesai: ['ok', 'Selesai ' + tgl(a['Selesai pada'])], lewat: ['', 'Perlu dicocokkan'], kini: ['kini', 'Sekarang'], nanti: ['', a.Kategori]}[k];
  return el('div', {class: 'kartu'}, el('span', {class: 'lencana ' + L[0]}, L[1]), el('h3', {style: 'margin-top:6px'}, a.Judul),
    p(tgl(a.Tanggal) + ', ' + a.Jam + (a.Kategori === 'Pribadi' ? '' : '. Rentang ' + tgl(a['Batas awal']) + ' sampai ' + tgl(a['Batas akhir'])), 'redup'),
    a.Catatan ? p('Catatan: ' + a.Catatan) : null,
    el('div', {class: 'baris'}, k !== 'selesai' && bisa('agendaStatus') ? el('button', {class: 'tombol', onclick: () => dlgSelesai(a)}, 'Tandai selesai') : null, el('button', {class: 'tombol kedua', onclick: () => dlgAgenda(a)}, 'Rincian')));
}
function dlgSelesai(a) {
  const b = el('button', {class: 'tombol lebar', onclick: () => kirim(b, 'agendaStatus', {id: a.ID, selesai: true, tanggal: nilai('ts'), catatan: nilai('cs')}, 'Ditandai selesai')}, 'Tandai selesai');
  buka(a.Judul, medan('Dilakukan pada', 'ts', {type: 'date', value: a.Tanggal <= D.hariIni && a.Tanggal >= D.profil.tanggalLahir ? a.Tanggal : D.hariIni, min: D.profil.tanggalLahir, max: D.hariIni}),
    medan('Catatan', 'cs', {value: a.Catatan, maxlength: 300, placeholder: 'Merek vaksin, hasil, nomor warna tinja'}), b);
}
function dlgAgenda(a) {
  const b = el('button', {class: 'tombol lebar', onclick: () => kirim(b, 'agendaTanggal', {id: a.ID, tanggal: nilai('ta'), jam: nilai('ja')}, 'Jadwal dan kalender diperbarui')}, 'Pindahkan jadwal');
  const c = el('button', {class: 'tombol kedua lebar', onclick: () => a.Status === 'Selesai' ? kirim(c, 'agendaStatus', {id: a.ID, selesai: false}, 'Dikembalikan') : kirim(c, 'agendaHapus', {id: a.ID}, 'Agenda dihapus')}, a.Status === 'Selesai' ? 'Batalkan tanda selesai' : 'Hapus agenda ini');
  buka(a.Judul, a.Keterangan ? p(a.Keterangan) : null, a.Sumber ? p('Sumber: ' + a.Sumber, 'redup') : null,
    a.Status === 'Selesai' || !bisa('agendaTanggal') ? null : [el('div', {class: 'dua'}, medan('Tanggal', 'ta', {type: 'date', value: a.Tanggal}), medan('Jam', 'ja', {type: 'time', value: a.Jam})), b],
    a.Status === 'Selesai' ? bisa('agendaStatus') && c : a.Kategori === 'Pribadi' && bisa('agendaHapus') ? c : null);
}
function dlgTambah() {
  const b = el('button', {class: 'tombol lebar', onclick: () => kirim(b, 'agendaTambah', {judul: nilai('jt'), tanggal: nilai('tt'), jam: nilai('wt'), ket: nilai('kt')}, 'Agenda masuk ke Google Calendar')}, 'Simpan agenda');
  buka('Tambah agenda', medan('Nama agenda', 'jt', {maxlength: 80, placeholder: 'Kontrol dokter anak'}), el('div', {class: 'dua'}, medan('Tanggal', 'tt', {type: 'date', value: D.hariIni}), medan('Jam', 'wt', {type: 'time', value: D.profil.jamAgenda})), medan('Keterangan', 'kt', {maxlength: 300}), b);
}
function agenda() {
  const a = urut(D.agenda), g = k => a.filter(x => keadaan(x) === k);
  const bagian = (t, x) => x.length ? [el('h2', {}, t), ...x.map(kartuAgenda)] : [];
  return [bisa('agendaTambah') ? el('button', {class: 'tombol lebar', onclick: dlgTambah}, 'Tambah agenda') : null, ...bagian('Sekarang', g('kini')), ...bagian('Akan datang', g('nanti')), ...bagian('Sudah lewat, perlu dicocokkan', g('lewat')), ...bagian('Selesai', g('selesai')),
    bisa('profil') ? el('details', {}, el('summary', {}, 'Data bayi dan pengingat'), formProfil()) : null,
    D.akun ? el('button', {class: 'tombol kedua lebar', onclick: dlgAkun}, 'Akun dan kalender') : null].filter(Boolean);
}

function cek() {
  const bayi = siapa === 'bayi', T = bayi ? D.tandaBayi : D.tandaIbu;
  const b = el('button', {class: 'tombol lebar', onclick: async () => {
    const d = {tanda: [...document.querySelectorAll('[data-t]:checked')].map(x => x.dataset.t), catatan: nilai('cc'), oleh: nilai('co')};
    if (bayi) { d.suhu = nilai('suhu'); d.napas = nilai('napas'); d.popok = nilai('popok'); }
    if (bayi && !d.tanda.length && !d.suhu && !d.napas && !d.popok && !$('#aman').checked) { b.parentNode.querySelectorAll('.galat').forEach(x => x.remove()); b.after(el('p', {class: 'galat', role: 'alert'}, 'Isi ukuran, centang tanda, atau centang "Sudah saya periksa".')); return; }
    if (await kirim(b, bayi ? 'cekBayi' : 'cekIbu', d, 'Hasil cek tersimpan')) scrollTo(0, 0);
  }}, 'Lihat hasil');
  const r = (bayi ? D.cek : D.ibu).slice().reverse().slice(0, 10);
  return [
    p('Bila kondisi tampak gawat, langsung berangkat. Jangan mengisi formulir ini dulu.'),
    bayi ? [medan('Suhu (\u00b0C)', 'suhu', {inputmode: 'decimal', placeholder: '36,8'}, 'Ukur dengan termometer, bukan rabaan. Boleh dikosongkan.'),
      el('div', {class: 'dua'}, medan('Napas per menit', 'napas', {inputmode: 'numeric', placeholder: '45'}), medan('Popok basah 24 jam', 'popok', {inputmode: 'numeric', placeholder: '7'}))] : null,
    el('h2', {}, 'Centang yang Anda lihat'),
    el('div', {class: 'kartu'}, Object.entries(T).map(([k, v]) => el('label', {class: 'centang'}, el('input', {type: 'checkbox', 'data-t': k}), v[1])),
      bayi ? el('label', {class: 'centang'}, el('input', {type: 'checkbox', id: 'aman'}), 'Sudah saya periksa, tidak ada tanda di atas') : null),
    medan('Catatan', 'cc', {maxlength: 300}), medan('Dicek oleh', 'co', {maxlength: 30, value: D.akun ? D.akun.nama : ''}), b,
    p('Sumber: ' + (bayi ? 'Buku KIA 2024 hal. 41-44, WHO 2022 no. 25, AAP.' : 'Buku KIA 2024 hal. 26-28, 32.'), 'redup'),
    r.length ? [el('h2', {}, 'Riwayat'), r.map(c => el('div', {class: 'kartu'}, el('h3', {}, c.Hasil), p(tgl(c.Tanggal) + ', ' + c.Jam + (c.Oleh ? ', ' + c.Oleh : '') + (c.Suhu ? '. Suhu ' + c.Suhu.replace('.', ',') + ' \u00b0C' : ''), 'redup'), c.Tanda ? p(c.Tanda) : null))] : null].flat(3).filter(Boolean);
}

/* ---- ASI perah ---- */
const jamKini = () => { const n = new Date(); return String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); };
const minumHari = t => (D.minum || []).filter(m => m.Tanggal === t).sort((a, b) => b.Jam.localeCompare(a.Jam));
const jumlahMl = x => x.reduce((n, m) => n + Number(m.Ml), 0);
function kartuMinum() {
  if (!bisa('minum') || !D.profil.tanggalLahir) return null;
  const x = minumHari(D.hariIni);
  return el('div', {class: 'kartu cek'}, el('div', {}, el('h3', {}, 'ASI perah hari ini'), p(x.length ? jumlahMl(x) + ' ml, ' + x.length + ' kali. Terakhir ' + x[0].Jam + ', ' + x[0].Ml + ' ml' + (x[0].Oleh ? ', ' + x[0].Oleh : '') : 'Belum ada catatan', 'redup')),
    el('button', {class: 'tombol', onclick: () => { tab = 'catat'; siapa = 'minum'; hasil = null; tampil(); scrollTo(0, 0); }}, 'Catat'));
}
function minum() {
  const b = el('button', {class: 'tombol lebar', onclick: () => kirim(b, 'minum', {ml: nilai('mm'), tanggal: nilai('mt'), jam: nilai('mj'), oleh: nilai('mo'), catatan: nilai('mc')}, 'Minum tercatat')}, 'Simpan');
  const hari = [...new Set((D.minum || []).map(m => m.Tanggal))].sort().reverse();
  return [medan('Jumlah yang diminum (ml)', 'mm', {type: 'number', inputmode: 'numeric', min: 1, max: 300}, 'Yang benar-benar diminum, bukan isi botol.'),
    el('div', {class: 'dua'}, medan('Tanggal', 'mt', {type: 'date', value: D.hariIni, min: D.profil.tanggalLahir, max: D.hariIni}), medan('Jam', 'mj', {type: 'time', value: jamKini()})),
    medan('Diberikan oleh', 'mo', {maxlength: 30, value: D.akun ? D.akun.nama : simpan.ambil('pemberi', ''), onchange: e => simpan.taruh('pemberi', e.target.value)}), medan('Catatan', 'mc', {maxlength: 200, placeholder: 'Gumoh, tertidur, menolak'}), b,
    p('Hanya ASI perah. Menyusu langsung tidak dihitung, jadi jumlah ini bukan ukuran cukup atau tidaknya ASI. Lihat popok basah dan berat badannya.', 'redup'),
    hari.length ? el('h2', {}, '7 hari terakhir') : null,
    ...hari.map(t => { const x = minumHari(t); return el('div', {class: 'kartu'}, el('h3', {}, (t === D.hariIni ? 'Hari ini' : tgl(t)) + ': ' + jumlahMl(x) + ' ml, ' + x.length + ' kali'),
      x.map(m => { const h = el('button', {class: 'tombol kedua', 'aria-label': 'Hapus catatan minum ' + tgl(t) + ' ' + m.Jam, onclick: () => kirim(h, 'minumHapus', {id: m.ID}, 'Dihapus')}, 'Hapus');
        return el('div', {class: 'baris', style: 'justify-content:space-between;align-items:center;flex-wrap:nowrap'}, el('span', {style: 'min-width:0;overflow-wrap:anywhere'}, m.Jam + ', ', el('strong', {}, m.Ml + ' ml'), (m.Oleh ? ', ' + m.Oleh : '') + (m.Catatan ? '. ' + m.Catatan : '')), bisa('minumHapus') ? h : null); })); })].filter(Boolean);
}

function tumbuh() {
  const w = D.berat.slice().sort((a, b) => a.Tanggal < b.Tanggal ? -1 : 1), lahir = Number(D.profil.beratLahir) || 0;
  const b = el('button', {class: 'tombol lebar', onclick: () => kirim(b, 'berat', {tanggal: nilai('bt'), gram: nilai('bg'), tempat: nilai('bp')}, 'Berat tersimpan')}, 'Simpan berat');
  const daftar = us => {
    const x = D.capaian.filter(c => c.Usia === us), batas = us === '3 bulan' && usia() >= 90 && x.some(c => c.Status === 'Belum');
    return [el('h2', {}, 'Perkembangan ' + us), batas ? el('div', {class: 'hasil t1'}, 'Ada butir yang belum bisa pada usia 3 bulan. Bawa bayi ke puskesmas atau dokter (Buku KIA 2024 hal. 53).') : null,
      el('div', {class: 'kartu'}, x.map(c => el('label', {class: 'centang', style: 'justify-content:space-between'}, el('span', {}, c.Butir),
        el('select', {style: 'width:112px;flex:none;margin:0', onchange: async e => { const s = e.target; s.disabled = true; try { D = await server('capaian', {id: c.ID, status: s.value}); tampil(); kabar('Tersimpan'); } catch (er) { s.disabled = false; kabar(er.message); } }},
          ['', 'Bisa', 'Belum'].map(o => el('option', {value: o, selected: c.Status === o}, o || 'Pilih'))))),
        p(us === '2 bulan' ? 'Sumber: AAP, Developmental Milestones' : 'Sumber: Buku KIA 2024 hal. 53', 'redup'))];
  };
  return [el('h2', {}, 'Berat badan'), el('div', {class: 'dua'}, medan('Tanggal', 'bt', {type: 'date', value: D.hariIni, min: D.profil.tanggalLahir, max: D.hariIni}), medan('Berat (gram)', 'bg', {type: 'number', inputmode: 'numeric', placeholder: '3200'})), medan('Ditimbang di', 'bp', {maxlength: 60, placeholder: 'Posyandu'}), b,
    lahir || w.length ? el('div', {class: 'kartu'}, lahir ? p('Lahir: ' + lahir.toLocaleString('id-ID') + ' g') : null, w.map((x, i) => { const s = Number(x.Gram) - (i ? Number(w[i-1].Gram) : lahir || Number(x.Gram));
      const h = el('button', {class: 'tombol kedua', 'aria-label': 'Hapus berat ' + tgl(x.Tanggal), onclick: () => kirim(h, 'beratHapus', {id: x.ID}, 'Dihapus')}, 'Hapus');
      return el('div', {class: 'baris', style: 'justify-content:space-between;align-items:center'}, el('span', {}, tgl(x.Tanggal) + ': ', el('strong', {}, Number(x.Gram).toLocaleString('id-ID') + ' g'), ' (' + (s > 0 ? '+' : '') + s.toLocaleString('id-ID') + ')'), bisa('beratHapus') ? h : null); })) : null,
    ...daftar('2 bulan'), ...daftar('3 bulan')].filter(Boolean);
}

/* ---- langit: berubah dari malam ke pagi sepanjang 13 minggu ---- */
const LANGIT = [['#151E45', '#3A4C8C'], ['#1F2C62', '#5566AE'], ['#2A3F85', '#8E86C4'], ['#2A5597', '#E3A6B4'], ['#2B68A8', '#FFD9A0']];
const langit = f => LANGIT[Math.max(0, Math.min(4, Math.floor(f * 5)))];
const majuBayi = () => D.profil.tanggalLahir ? usia() / 91 : 0;
const svg = (isi, kelas) => { const e = el('div', {class: kelas}); e.innerHTML = isi; return e; };

function kepala() {
  const w = langit(majuBayi()), k = $('#kepala');
  document.documentElement.style.setProperty('--atas', w[0]); document.documentElement.style.setProperty('--bawah', w[1]);
  let nama = 'Panduan Bayi', besar = 'Tiga bulan pertama', ket = '';
  if (menunggu()) { const s = beda(D.hariIni, D.profil.hpl); nama = D.profil.nama || 'Menunggu si kecil'; besar = s > 0 ? s + ' hari lagi' : s === 0 ? 'Perkiraan lahir hari ini' : 'Lewat ' + -s + ' hari'; ket = 'Perkiraan lahir ' + tgl(D.profil.hpl); }
  else if (D.profil.tanggalLahir) { const h = usia(), m = Math.floor(h / 7); nama = D.profil.nama || 'Si kecil'; besar = h < 7 ? 'Usia ' + h + ' hari' : m + ' minggu' + (h % 7 ? ' ' + h % 7 + ' hari' : ''); ket = 'Lahir ' + tgl(D.profil.tanggalLahir); }
  k.replaceChildren(el('div', {class: 'judul'}, p(nama), el('h1', {}, besar), ket ? p(ket) : null), el('button', {class: 'darurat', onclick: () => bukaDarurat()}, 'Darurat'));
}
const MENU = [['hari', 'Hari ini'], ['jalan', 'Perjalanan'], ['agenda', 'Agenda'], ['catat', 'Catat'], ['panduan', 'Panduan']];
function tampil() {
  kepala();
  document.body.dataset.tab = tab;
  $('#nav').replaceChildren(...MENU.filter(([k]) => k !== 'catat' || bisa('cekBayi')).map(([k, t]) => el('button', {'aria-current': tab === k ? 'page' : null, onclick: () => { tab = k; hasil = null; tampil(); if (k === 'jalan') keKini(); else scrollTo(0, 0); }}, t)));
  const siap = D.profil.tanggalLahir || D.profil.hpl;
  let isi;
  if (tab === 'panduan') isi = panduan();
  else if (!TAUT) isi = sambungkan();
  else if (D.menunggu) isi = layarMenunggu();
  else if (!siap && D !== KOSONG && !bisa('profil')) isi = [p('Orang tua belum mengisi data bayi. Panduan dan langkah darurat sudah bisa dibaca.', 'kartu'), kartuBantu()];
  else if (!siap) isi = D === KOSONG ? el('div', {class: 'kartu'}, 'Memuat data...') : [D.akun ? p('Email sudah terverifikasi. Isi data bayi, lalu semua jadwal masuk ke kalender Anda.', 'kartu') : null, formProfil()];
  else if (tab === 'catat' && menunggu()) isi = p('Cek bayi, berat, dan perkembangan bisa dicatat setelah tanggal lahir diisi di Hari ini.', 'kartu');
  else isi = ({hari: menunggu() ? hariTunggu : hari, jalan, agenda, catat})[tab]();
  $('#isi').replaceChildren(...[luring && TAUT ? el('div', {class: 'luring'}, 'Data terakhir yang tersimpan di HP ini. ', el('button', {onclick: segarkan}, 'Muat ulang')) : null, kartuHasil(), ...(siap && tab === 'hari' ? [isi].flat().flatMap((x, i) => i ? [x] : [x, kartuPermintaan(), kartuPesan(), kartuKalender(), bisa('cekBayi') ? null : kartuBantu()]).concat(bisa('cekBayi') ? kartuBantu() : null) : [isi])].flat().filter(Boolean));
}
/* ---- masuk dengan email ---- */
const alamatServer = () => SERVER || cekServer(typeof ALAMAT_SERVER === 'string' ? ALAMAT_SERVER : '');
const galatDi = (b, t) => { b.parentNode.querySelectorAll('.galat').forEach(x => x.remove()); if (t) b.after(el('p', {class: 'galat', role: 'alert'}, t)); };
async function jalankan(b, teks, kerja) {
  if (sibuk) return; sibuk = true; const semula = b.textContent; b.disabled = true; b.textContent = teks; galatDi(b);
  try { await kerja(); } catch (e) { b.disabled = false; b.textContent = semula; galatDi(b, e.message); } finally { sibuk = false; }
}
const keKode = async email => { await kirimKe(alamatServer(), '', 'mintaKode', {email, setuju: true}); daftar = {tahap: 'kode', email}; tampil(); const k = $('#kode'); if (k) k.focus(); };
async function cocokkan(lagi) {
  const kode = daftar.kode || nilai('kode');
  const r = await kirimKe(alamatServer(), '', 'verifikasi', Object.assign({email: daftar.email, kode}, lagi));
  if (r.kenalan) { daftar = Object.assign({}, daftar, {tahap: 'kenalan', kode}); tampil(); return; }
  if (r.undangan) { daftar = Object.assign({}, daftar, {tahap: 'undangan', kode, dari: r.undangan}); tampil(); return; }
  pakaiTaut({u: alamatServer(), k: r.token}); D = r.data; simpan.taruh('data', D); daftar = {tahap: 'email', email: ''}; tab = 'hari'; tampil(); scrollTo(0, 0);
  kabar('Email terverifikasi.');
}
const PERAN = ['Eyang Uti', 'Pendamping', 'Kakek', 'Nenek'], sebut = r => r === 'Eyang Uti' ? r : r.toLowerCase();
const pilihPeran = (id, isi, kini) => el('select', {id}, isi.map(o => el('option', {value: o, selected: o === kini}, o || 'Pilih peran')));
function masuk() {
  if (daftar.tahap === 'kenalan') {
    const b = el('button', {class: 'tombol lebar', type: 'submit'}, 'Minta bergabung');
    return el('form', {class: 'kartu', novalidate: true, onsubmit: e => { e.preventDefault(); if (!nilai('pn') || !nilai('pp')) return galatDi(b, 'Isi nama dan peran Anda.'); jalankan(b, 'Mengirim permintaan...', () => cocokkan({nama: nilai('pn'), peran: nilai('pp')})); }},
      el('h2', {}, 'Anda siapanya bayi?'), p('Orang tua bayi akan melihat permintaan ini dan menyetujuinya.'), medan('Nama', 'pn', {maxlength: 40, autocomplete: 'name'}),
      el('label', {for: 'pp'}, 'Peran', pilihPeran('pp', ['', ...PERAN])), b);
  }
  if (daftar.tahap === 'undangan') {
    const a = el('button', {class: 'tombol lebar', onclick: () => jalankan(a, 'Menggabungkan...', () => cocokkan({gabung: true}))}, 'Gabung ke keluarga ini');
    const b = el('button', {class: 'tombol kedua lebar', onclick: () => jalankan(b, 'Menyiapkan...', () => cocokkan({gabung: false}))}, 'Buat catatan sendiri');
    return el('div', {class: 'kartu'}, el('h2', {}, 'Anda diundang'), p(daftar.dari + ' mengundang Anda mencatat bayi yang sama. Bila bergabung, semua anggota bisa melihat dan mengubah catatan yang sama. Gabung hanya bila Anda mengenal pengundangnya.'), a, b);
  }
  if (daftar.tahap === 'kode') {
    const b = el('button', {class: 'tombol lebar', type: 'submit'}, 'Verifikasi');
    const u = el('button', {class: 'tombol kedua lebar', type: 'button', onclick: () => jalankan(u, 'Mengirim...', async () => { await keKode(daftar.email); kabar('Kode baru dikirim.'); })}, 'Kirim ulang kode');
    return el('form', {class: 'kartu', novalidate: true, onsubmit: e => { e.preventDefault(); if (!/^\d{6}$/.test(nilai('kode').replace(/\s/g, ''))) return galatDi(b, 'Isi 6 angka dari email.'); jalankan(b, 'Menyiapkan kalender...', () => cocokkan()); }},
      el('h2', {}, 'Cek email Anda'), p('Kode 6 angka dikirim ke ' + daftar.email + '. Berlaku 10 menit. Lihat juga folder Spam.'),
      medan('Kode dari email', 'kode', {inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 7, class: 'kode'}), b, u,
      el('button', {class: 'kecil-taut', type: 'button', onclick: () => { daftar = {tahap: 'email', email: daftar.email}; tampil(); }}, 'Ganti email'));
  }
  const b = el('button', {class: 'tombol lebar', type: 'submit'}, 'Kirim kode ke email');
  return el('form', {class: 'kartu', novalidate: true, onsubmit: e => { e.preventDefault(); const m = nilai('email').toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(m)) return galatDi(b, 'Alamat email belum benar.');
      if (!$('#setuju').checked) return galatDi(b, 'Centang persetujuan dulu.'); jalankan(b, 'Mengirim kode...', () => keKode(m)); }},
    el('h2', {}, 'Daftar atau masuk'), p('Pakai email yang terhubung ke Google Calendar, misalnya Gmail. Tidak perlu kata sandi.'),
    medan('Email', 'email', {type: 'email', autocomplete: 'email', inputmode: 'email', value: daftar.email, maxlength: 200}),
    el('label', {class: 'centang'}, el('input', {type: 'checkbox', id: 'setuju'}), 'Saya setuju email dan catatan bayi saya disimpan di Google Drive dan Google Calendar pengelola alat ini. Pengelola dapat melihatnya. Saya bisa menghapus akun kapan saja.'), b);
}
function sambungkan() {
  const b = el('button', {class: 'tombol lebar', onclick: () => { const x = pecah(nilai('tl')), t = x.taut;
    if (t) { pakaiTaut(t); tampil(); segarkan(); return; }
    if (x.server) { SERVER = x.server; simpan.taruh('server', SERVER); tampil(); return; }
    galatDi(b, 'Tautan belum lengkap. Salin seluruhnya, termasuk bagian setelah tanda #.'); }}, 'Sambungkan');
  const tempel = [p('Tautan didapat dari pengelola alat ini. Cukup sekali di setiap HP.'), medan('Tautan', 'tl', {type: 'url', autocomplete: 'off'}), b];
  return [alamatServer() ? [masuk(), el('details', {}, el('summary', {}, 'Punya tautan keluarga?'), ...tempel)] : el('div', {class: 'kartu'}, el('h2', {}, 'Tempel tautan'), ...tempel),
    p('Tanpa mendaftar pun, tab Panduan dan tombol Darurat sudah bisa dibaca.', 'redup')].flat();
}

/* ---- pesan keluarga dan notifikasi ---- */
// Service worker tidak bisa membaca localStorage, jadi alamat dan sesi dititipkan di Cache HP ini.
const titip = t => { if ('caches' in window) caches.open('bayi90-sesi').then(c => t ? c.put('sesi', new Response(JSON.stringify(t))) : c.delete('sesi')).catch(() => {}); };
const namaKu = () => D.akun ? D.akun.nama : simpan.ambil('pemberi', '');
const belumBaca = () => { const x = D.pesan || [], i = x.findIndex(m => m.id === simpan.ambil('pesanDibaca', '')); return x.slice(i + 1).filter(m => !m.saya).length; };
const waktuPesan = w => { const [t, j] = w.split(' '); return (t === D.hariIni ? '' : tgl(t) + ', ') + j; };
function kartuPesan() {
  if (!Array.isArray(D.pesan) || D.menunggu) return null;
  const n = belumBaca(), a = D.pesan[D.pesan.length - 1];
  return el('div', {class: 'kartu cek'}, el('div', {style: 'min-width:0'}, el('h3', {}, 'Pesan keluarga', n ? el('span', {class: 'lencana kini', style: 'margin-left:8px'}, n + ' baru') : null), p(a ? a.oleh + ': ' + (a.isi.length > 70 ? a.isi.slice(0, 70) + '...' : a.isi) : 'Belum ada pesan', 'redup')),
    el('button', {class: 'tombol' + (n ? '' : ' kedua'), onclick: bukaPesan}, 'Buka'));
}
function bukaPesan() {
  const daftarPesan = el('div', {class: 'pesan-daftar', role: 'log', 'aria-label': 'Pesan keluarga', tabindex: '0'}), isi = el('textarea', {id: 'pi', rows: 2, maxlength: 500, 'aria-label': 'Tulis pesan', placeholder: 'Tulis pesan'}), notif = el('div', {});
  const b = el('button', {class: 'tombol lebar', onclick: () => jalankan(b, 'Mengirim...', async () => {
    if (!isi.value.trim()) throw new Error('Tulis pesannya dulu.');
    const s = await langgananKu().catch(() => null), n = $('#pn2'); if (n) simpan.taruh('pemberi', n.value.trim());
    terima(await server('pesan', {isi: isi.value, oleh: namaKu(), alamat: s ? s.endpoint : ''})); isi.value = ''; b.disabled = false; b.textContent = 'Kirim'; })}, 'Kirim');
  const terima = d => { const bawah = daftarPesan.scrollHeight - daftarPesan.scrollTop - daftarPesan.clientHeight < 60, lama = (D.pesan || []).map(m => m.id).join(); D.pesan = d.pesan; simpan.taruh('data', D); if (lama !== D.pesan.map(m => m.id).join()) isikan(bawah); };
  function isikan(keBawah) {
    daftarPesan.replaceChildren(...(D.pesan.length ? D.pesan.map(m => {
      const h = m.hapus ? el('button', {class: 'pesan-hapus', 'aria-label': 'Hapus pesan ' + m.oleh + ' ' + waktuPesan(m.waktu), onclick: () => { if (h.dataset.yakin) jalankan(h, 'Menghapus...', async () => terima(await server('pesanHapus', {id: m.id}))); else { h.dataset.yakin = 1; h.textContent = 'Yakin hapus?'; } }}, 'Hapus') : null;
      return el('div', {class: 'pesan' + (m.saya ? ' saya' : '')}, el('b', {}, m.saya ? 'Anda' : m.oleh, m.peran && !m.saya && m.peran !== m.oleh ? el('span', {class: 'redup'}, ', ' + sebut(m.peran)) : null), el('p', {}, m.isi), el('div', {class: 'pesan-kaki'}, el('span', {}, waktuPesan(m.waktu)), h)); }) : [p('Belum ada pesan. Misalnya: "Uti datang jam 9, ASI di kulkas rak atas."', 'redup')]));
    if (D.pesan.length) simpan.taruh('pesanDibaca', D.pesan[D.pesan.length - 1].id);
    if (keBawah) daftarPesan.scrollTop = daftarPesan.scrollHeight;
  }
  const dlg = $('#dlg'); if (dlg.open) dlg.close();
  buka('Pesan keluarga', daftarPesan, D.akun ? null : medan('Nama Anda', 'pn2', {maxlength: 30, value: namaKu()}), isi, b, notif,
    p('Semua anggota yang disetujui bisa membaca, termasuk kakek dan nenek. Keadaan darurat jangan lewat pesan: langsung telepon.', 'redup'));
  isikan(true); gambarNotif(notif);
  const ambil = async () => { if (document.hidden || sibuk) return; try { terima(await kirimKe(TAUT.u, TAUT.k, 'pesanMuat')); } catch (e) {} };
  ambil(); const w = setInterval(ambil, 15000);
  dlg.addEventListener('close', () => { clearInterval(w); if (!$('#cerita').open) tampil(); }, {once: true});
}
const bisaNotif = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const langgananKu = async () => bisaNotif() ? (await navigator.serviceWorker.ready).pushManager.getSubscription() : null;
const kunciBita = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - t.length % 4) % 4)), c => c.charCodeAt(0));
async function nyalakanNotif() {
  if (await Notification.requestPermission() !== 'granted') throw new Error('Izin notifikasi belum diberikan. Buka setelan HP untuk aplikasi ini, lalu izinkan notifikasi.');
  const r = await navigator.serviceWorker.ready; let s = await r.pushManager.getSubscription();
  if (s && simpan.ambil('kunciPush', '') !== D.kunciPush) { await s.unsubscribe(); s = null; }
  if (!s) { try { s = await r.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: kunciBita(D.kunciPush)}); } catch (e) { throw new Error('Browser ini tidak bisa menyalakan notifikasi. Coba Chrome di Android, atau ikon layar utama di iPhone.'); } }
  simpan.taruh('kunciPush', D.kunciPush); titip(TAUT); await server('langganan', {alamat: s.endpoint}); simpan.taruh('notif', TAUT.k.slice(-12));
}
function matikanNotif() { simpan.taruh('notif', ''); langgananKu().then(s => s && s.unsubscribe()).catch(() => {}); }
async function gambarNotif(w) {
  const iphone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), terpasang = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (!bisaNotif()) { w.replaceChildren(p(iphone && !terpasang ? 'Supaya pesan muncul sebagai notifikasi: di Safari ketuk Share > Add to Home Screen, lalu buka dari ikonnya. Perlu iOS 16.4 atau lebih baru.' : 'Browser ini belum mendukung notifikasi. Pesan tetap terlihat saat aplikasi dibuka.', 'redup')); return; }
  const nyala = Notification.permission === 'granted' && simpan.ambil('notif', '') === TAUT.k.slice(-12) && !!await langgananKu().catch(() => null);
  const b = el('button', {class: 'tombol kedua lebar', onclick: () => jalankan(b, 'Mengatur...', async () => { if (nyala) { const s = await langgananKu(); if (s) await server('langgananHapus', {alamat: s.endpoint}); matikanNotif(); await new Promise(r => setTimeout(r, 300)); } else await nyalakanNotif(); await gambarNotif(w); })}, nyala ? 'Matikan notifikasi di HP ini' : 'Nyalakan notifikasi di HP ini');
  w.replaceChildren(b);
}

/* ---- peran dan anggota ---- */
function layarMenunggu() {
  const b = el('button', {class: 'tombol lebar', onclick: () => jalankan(b, 'Memeriksa...', async () => { D = await server('muat'); if (D.menunggu) { b.disabled = false; b.textContent = 'Periksa lagi'; kabar('Belum disetujui.'); } else tampil(); })}, 'Periksa lagi');
  const k = el('button', {class: 'tombol kedua lebar', onclick: () => jalankan(k, 'Keluar...', async () => { await server('keluar'); lepas(); tampil(); })}, 'Keluar');
  return [el('div', {class: 'kartu'}, el('h2', {}, 'Menunggu persetujuan'), p('Permintaan ' + D.akun.nama + ' sebagai ' + sebut(D.akun.peran) + ' sudah dikirim ke orang tua bayi. Setelah disetujui, jadwal terbuka di sini dan kalender dibagikan ke ' + D.akun.email + '.'), b, k), kartuBantu()];
}
const anggotaTunggu = () => D.akun && bisa('aturAnggota') ? D.akun.anggota.filter(x => x.status === 'Menunggu') : [];
function kartuPermintaan() {
  const n = anggotaTunggu().length;
  return n ? el('div', {class: 'hasil t1'}, el('h3', {}, n + ' orang minta bergabung'), el('div', {class: 'baris'}, el('button', {class: 'tombol kedua', onclick: dlgAkun}, 'Lihat permintaan'))) : null;
}
const BANTU = {'Eyang Uti': ['c11', 'g1', 'c1', 'c2', 'c6', 'c4', 'd0'], Pendamping: ['c0', 'c2', 'c6', 'c4', 'd0'], Kakek: ['c9', 'g2', 'g8', 'd0'], Nenek: ['c9', 'c2', 'g2', 'g8', 'd0']};
function kartuBantu() {
  const r = D.akun && BANTU[D.akun.peran]; if (!r) return null;
  return el('section', {}, el('h2', {}, 'Yang bisa ' + sebut(D.akun.peran) + ' bantu'), r.map(k => barisCerita(ceritaPelajaran(k))));
}
function barisAnggota(x) {
  const ket = {Menunggu: 'menunggu persetujuan', Diundang: 'diundang, belum masuk', Aktif: x.saya ? 'Anda' : ''}[x.status];
  const isi = [el('strong', {}, x.nama || x.email), p(x.peran + (ket ? ', ' + ket : ''), 'redup'), x.email && x.nama ? p(x.email, 'redup') : null];
  if (!bisa('aturAnggota') || x.peran === 'Orang tua') return el('li', {class: 'anggota'}, isi);
  const id = 'r' + x.id, s = pilihPeran(id, PERAN, x.peran), tunggu = x.status === 'Menunggu';
  const a = el('button', {class: 'tombol' + (tunggu ? '' : ' kedua'), onclick: () => jalankan(a, 'Menyimpan...', async () => { D = await server('aturAnggota', {id: x.id, peran: s.value}); dlgAkun(); kabar(tunggu ? 'Disetujui.' : 'Peran diganti.'); })}, tunggu ? 'Setujui' : 'Ganti peran');
  const t = el('button', {class: 'tombol kedua', onclick: () => jalankan(t, 'Memproses...', async () => { D = await server('aturAnggota', {id: x.id, keluarkan: true}); dlgAkun(); kabar(tunggu ? 'Ditolak.' : 'Dikeluarkan.'); })}, tunggu ? 'Tolak' : 'Keluarkan');
  s.setAttribute('aria-label', 'Peran ' + (x.nama || x.email));
  return el('li', {class: 'anggota'}, isi, s, el('div', {class: 'baris'}, a, t));
}

/* ---- kalender dan akun ---- */
function kartuKalender(paksa) {
  const a = D.akun; if (!a || a.pemasang || !a.kalender || (!paksa && simpan.ambil('kalenderSiap', false))) return null;
  const u = el('button', {class: 'tombol kedua', onclick: () => jalankan(u, 'Mengirim...', async () => { D = await server('bagikanUlang'); u.disabled = false; u.textContent = 'Kirim ulang undangan'; kabar('Undangan kalender dikirim ke email.'); })}, 'Kirim ulang undangan');
  return el('div', {class: 'kartu'}, el('h2', {}, 'Hubungkan ke Google Calendar'),
    el('ol', {class: 'langkah-kalender'}, el('li', {}, 'Ketuk tombol di bawah, pilih akun ' + a.email + ', lalu ketuk Tambahkan. Semua jadwal langsung muncul dan ikut berubah bila Anda mengubahnya di sini.'),
      el('li', {}, 'Supaya berbunyi: di aplikasi Google Calendar buka Setelan, pilih "Panduan Bayi 0-3 Bulan", lalu tambahkan notifikasi 1 hari dan 2 jam sebelumnya.')),
    p('Bila tombolnya hanya membuka aplikasi, buka email dari Google berjudul berbagi kalender dan ketuk tautannya.', 'redup'),
    el('div', {class: 'baris'}, el('a', {class: 'tombol', target: '_blank', rel: 'noopener', href: 'https://calendar.google.com/calendar/u/0?cid=' + encodeURIComponent(a.kalender)}, 'Tambahkan kalender'), u,
      paksa ? null : el('button', {class: 'tombol kedua', onclick: () => { simpan.taruh('kalenderSiap', true); tampil(); }}, 'Sudah')));
}
function dlgAkun() {
  const a = D.akun, i = el('button', {class: 'tombol lebar', onclick: () => jalankan(i, 'Menyimpan...', async () => { D = await server('undang', {email: nilai('eu'), nama: nilai('en'), peran: nilai('ep')}); dlgAkun(); kabar('Tercatat. Minta ia masuk dengan email itu.'); })}, 'Undang');
  const k = el('button', {class: 'tombol kedua lebar', onclick: () => jalankan(k, 'Keluar...', async () => { await server('keluar'); lepas(); $('#dlg').close(); tampil(); })}, 'Keluar dari HP ini');
  const h = el('button', {class: 'tombol merah lebar', onclick: () => jalankan(h, 'Menghapus...', async () => { await server('hapusAkun', {email: nilai('eh')}); lepas(); $('#dlg').close(); tampil(); kabar('Akun dihapus.'); })}, 'Hapus akun');
  if ($('#dlg').open) $('#dlg').close();
  const urutan = a.anggota.slice().sort((x, y) => (y.status === 'Menunggu') - (x.status === 'Menunggu') || (y.peran === 'Orang tua') - (x.peran === 'Orang tua'));
  buka('Akun', p('Masuk sebagai ' + (a.nama || a.email) + ', ' + sebut(a.peran)), el('h3', {}, 'Anggota keluarga'), el('ul', {class: 'daftar-anggota'}, urutan.map(barisAnggota)),
    bisa('undang') ? el('details', {}, el('summary', {}, 'Undang anggota'), p('Ia membuka halaman yang sama, lalu masuk dengan email ini. Tidak perlu menunggu persetujuan lagi.'), medan('Nama', 'en', {maxlength: 40, autocomplete: 'off'}), medan('Email', 'eu', {type: 'email', autocomplete: 'off'}),
      el('label', {for: 'ep'}, 'Peran', pilihPeran('ep', ['', ...(a.anggota.filter(x => x.peran === 'Orang tua').length < 2 ? ['Orang tua'] : []), ...PERAN])), i) : null,
    el('details', {}, el('summary', {}, 'Siapa bisa apa'), el('ul', {}, el('li', {}, 'Semua: membaca dan menulis pesan keluarga.'), el('li', {}, 'Orang tua: semua, termasuk data bayi, cek ibu, dan anggota.'), el('li', {}, 'Eyang Uti: seperti pendamping, ditambah mengisi data bayi serta menambah dan memindah agenda. Cek ibu tidak terlihat.'), el('li', {}, 'Pendamping: melihat jadwal, mengisi cek bayi, ASI perah, berat, dan perkembangan, serta menandai agenda selesai. Cek ibu tidak terlihat.'), el('li', {}, 'Kakek dan nenek: melihat jadwal dan panduan. Catatan kesehatan tidak terlihat.'))),
    kartuKalender(true), k,
    el('details', {}, el('summary', {}, 'Hapus akun'), p(a.utama ? 'Akses Anda dan kalender yang dibagikan dicabut. Catatan bayi tetap tersimpan di spreadsheet pengelola.' : 'Bila Anda anggota terakhir, catatan dan kalendernya ikut dihapus dan tidak bisa dikembalikan.'), medan('Ketik email Anda', 'eh', {type: 'email', autocomplete: 'off'}), h));
}
function pakaiTaut(t) { if (!TAUT || TAUT.u !== t.u || TAUT.k !== t.k) { const lama = simpan.ambil('taut', null); if (lama && (lama.u !== t.u || lama.k !== t.k)) { simpan.taruh('data', null); D = KOSONG; } } TAUT = t; simpan.taruh('taut', t); titip(t); }

/* ---- cerita bergambar ---- */
const tenang = () => diam || matchMedia('(prefers-reduced-motion: reduce)').matches;
const sudah = c => dibaca.includes(c.kode);
function tandai(c) { if (!sudah(c)) { dibaca.push(c.kode); simpan.taruh('dibaca', dibaca); } }
const cari = kode => { const n = Number(kode.slice(1)); if (kode[0] === 't') { const x = D.tips.find(y => y[0] === n); return x && ceritaTips(x); } if (kode[0] === 'p') { const x = D.tipsHamil.find(y => y[0] === n); return x && ceritaHamil(x); } return null; };
function ceritaHariIni() {
  if (menunggu()) {
    const s = beda(D.hariIni, D.profil.hpl), x = D.tipsHamil.filter(y => s <= y[0]).pop(), c = x && ceritaHamil(x);
    if (c && !sudah(c)) return c;
    return ceritaPelajaran(URUTAN_HAMIL[((Math.round(u(D.hariIni) / HARI) % URUTAN_HAMIL.length) + URUTAN_HAMIL.length) % URUTAN_HAMIL.length]);
  }
  const h = usia(), c = ceritaTips(D.tips.filter(y => y[0] <= h).pop());
  return c.hari === h || !sudah(c) ? c : pelajaranHari(h);
}
const WARNA = ['#C4DBF8', '#FFE3A1', '#C5E8E2', '#FBD3DB'];
function putar(c) {
  let i = 0, lain = false; const n = c.layar.length, d = $('#cerita'), awal = {x: 0};
  const pindah = v => { if (v < 0) return; if (v > n) { d.close(); return; } i = v; lain = false; gambarLayar(); };
  function gambarLayar() {
    const akhir = i === n; if (akhir) tandai(c);
    const [t, g0] = akhir ? ['Selesai dibaca', 'selesai'] : c.layar[i], dua = G.pasangan(g0), g = lain && dua ? dua : g0;
    const panggung = svg(G.buat(g, akhir ? 'Bayi gembira' : 'Ilustrasi: ' + t, tenang() ? 'diam' : 'gerak'), 'panggung' + (diam ? ' diam' : '') + (G.film.includes(g) ? ' berfilm' : ''));
    if (!G.film.includes(g)) panggung.style.background = akhir ? '#FFE3A1' : g === 'jangan' ? '#F9CFCB' : WARNA[i % 4];
    const ganti = dua ? el('button', {class: 'sudut', onclick: () => { lain = !lain; gambarLayar(); $('.sudut').focus({preventScroll: true}); }}, g.endsWith('_u') ? 'Lihat dari dekat' : 'Lihat seluruh badan') : null;
    const maju = el('button', {class: 'tombol kuning', onclick: () => pindah(i + 1)}, akhir ? 'Tutup' : i === n - 1 ? 'Selesai' : 'Lanjut');
    d.replaceChildren(el('div', {class: 'ruas', role: 'img', 'aria-label': 'Langkah ' + Math.min(i + 1, n) + ' dari ' + n}, c.layar.map((_, x) => el('i', {class: x <= i ? 'isi' : ''}))),
      el('div', {class: 'atasan'}, el('strong', {}, c.judul), el('button', {class: 'kecil', 'aria-label': 'Tutup panduan', onclick: () => d.close()}, 'Tutup')), panggung, ...(ganti ? [ganti] : []),
      el('div', {class: 'teks', 'aria-live': 'polite'}, el('p', {class: 'langkah'}, t), akhir ? el('p', {class: 'redup'}, 'Sumber: ' + c.sumber) : null,
        akhir && c.kode[0] === 'd' ? el('p', {class: 'redup'}, 'Bacaan ini tidak menggantikan pelatihan pertolongan pertama.') : null),
      el('div', {class: 'kendali'}, el('button', {class: 'kecil', onclick: () => { diam = !diam; simpan.taruh('diam', diam); gambarLayar(); }}, diam ? 'Gerakkan gambar' : 'Hentikan gerak'), el('button', {class: 'tombol kedua', disabled: i === 0, onclick: () => pindah(i - 1)}, 'Kembali'), maju));
    muat(); maju.focus({preventScroll: true});
  }
  // Tulisan harus terbaca penuh: bila tidak cukup, gambarnya yang mengecil.
  function muat() {
    const f = d.querySelector('.panggung .film'), t = d.querySelector('.teks'); if (!f || !d.open) return; f.style.width = '';
    for (let k = 0; k < 3; k++) { const lebih = Math.max(t.scrollHeight - t.clientHeight, d.scrollHeight - d.clientHeight); if (lebih < 2 || f.offsetWidth < 190) break; f.style.width = Math.max(190, f.offsetWidth - (lebih + 2) * 720 / 552) + 'px'; f.style.margin = 'auto'; }
  }
  d.ontouchstart = e => { awal.x = e.touches[0].clientX; awal.y = e.touches[0].clientY; };
  d.ontouchend = e => { const x = e.changedTouches[0].clientX - awal.x, y = e.changedTouches[0].clientY - awal.y; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) { if (x < 0 && i < n) pindah(i + 1); if (x > 0) pindah(i - 1); } };
  d.onkeydown = e => { if (e.key === 'ArrowRight' && i < n) pindah(i + 1); if (e.key === 'ArrowLeft') pindah(i - 1); };
  d.onclose = () => { removeEventListener('resize', muat); d.replaceChildren(); tampil(); };
  gambarLayar(); d.showModal(); muat(); addEventListener('resize', muat);
}
function kartuCerita() {
  const c = ceritaHariIni(), baca = sudah(c);
  return el('section', {class: 'utama' + (diam ? ' diam' : '')}, svg(G.buat(sampul(c), 'Ilustrasi ' + c.judul, tenang() ? 'diam' : 'gerak'), 'bulan' + (G.film.includes(sampul(c)) ? ' berfilm' : '')),
    el('div', {class: 'utama-teks'}, svg(G.kuna(), 'kuna-kecil'), el('div', {}, el('h2', {}, c.judul), p(c.layar.length + ' langkah bergambar' + (c.khusus ? ', khusus untuk masa ini' : ', panduan hari ini')))),
    el('button', {class: 'tombol kuning lebar', onclick: () => putar(c)}, baca ? 'Lihat lagi' : 'Mulai panduan'));
}

/* ---- perjalanan ---- */
function jalan() {
  const S = [...D.tipsHamil.map(ceritaHamil), ...D.tips.map(ceritaTips)], lahir = !!D.profil.tanggalLahir, h = lahir ? usia() : -beda(D.hariIni, D.profil.hpl);
  let kini = -1; S.forEach((c, i) => { if (c.hari <= h && (lahir || c.hari < 0)) kini = i; });
  const J = 118, X = i => 50 + 27 * Math.sin(i * 1.15), T = S.length * J + 60;
  let d = ''; S.forEach((c, i) => { const x = X(i) * 3.6, y = 60 + i * J; d += i ? `C${X(i - 1) * 3.6} ${y - J / 2} ${x} ${y - J / 2} ${x} ${y}` : `M${x} ${y}`; });
  const peta = el('div', {class: 'peta', style: 'height:' + T + 'px'}, svg(`<svg viewBox="0 0 360 ${T}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".38" stroke-width="7" stroke-dasharray="1 15" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`, 'garis'));
  S.forEach((c, i) => {
    const kanan = X(i) < 50, b = el('button', {class: 'lampu' + (i <= kini ? ' nyala' : '') + (i === kini ? ' kini' : ''), style: `top:${60 + i * J}px;left:${X(i)}%`, id: i === kini ? 'kini' : null, onclick: () => putar(c)},
      svg(G.buat(sampul(c), '', 'mini'), 'mini diam'), el('span', {class: 'nama ' + (kanan ? 'kanan' : 'kiri')}, el('b', {}, c.judul.replace('Persiapan: ', '').replace(/^./, z => z.toUpperCase())), el('span', {}, (c.hari < 0 ? -c.hari + ' hari sebelum lahir' : c.hari === 0 ? 'Saat lahir' : 'Mulai hari ke-' + c.hari) + (sudah(c) ? ', sudah dibaca' : ''))));
    if (i === kini) b.append(svg(G.kuna(), 'kuna-peta'));
    peta.append(b);
  });
  return [p('Ketuk lampu untuk membuka panduannya. Yang belum menyala boleh dibaca lebih dulu.', 'petunjuk'), peta];
}
const keKini = () => { const e = $('#kini'); if (e) e.scrollIntoView({block: 'center'}); else scrollTo(0, 0); };

/* ---- hari ini ---- */
function hariTunggu() {
  const s = beda(D.hariIni, D.profil.hpl);
  const b = el('button', {class: 'tombol lebar', onclick: () => kirim(b, 'profil', Object.assign({}, D.profil, {tanggalLahir: nilai('ltgl'), jamLahir: nilai('ljam'), beratLahir: nilai('lbrt')}), 'Selamat! Jadwal 3 bulan masuk ke Google Calendar.')}, 'Buat jadwal 3 bulan');
  return [kartuCerita(),
    s < 0 ? el('div', {class: 'hasil t1'}, 'Perkiraan lahir sudah lewat. Tetap ikuti jadwal kontrol, dan hubungi bidan atau dokter kandungan bila belum diperiksa.') : null,
    !bisa('profil') ? null : el('div', {class: 'kartu'}, el('h3', {}, 'Bayi sudah lahir?'), p('Isi tanggal sebenarnya. Semua jadwal disusun dari tanggal itu, bukan dari perkiraan.', 'redup'),
      el('div', {class: 'baris'}, el('button', {class: 'tombol', onclick: () => buka('Bayi sudah lahir', el('div', {class: 'dua'}, medan('Tanggal lahir', 'ltgl', {type: 'date', max: D.hariIni, value: s <= 0 ? D.profil.hpl : D.hariIni}), medan('Jam lahir', 'ljam', {type: 'time'})), medan('Berat lahir (gram)', 'lbrt', {type: 'number', inputmode: 'numeric'}), b)}, 'Isi tanggal lahir'))),
    el('h2', {}, 'Siapkan sebelum lahir'), ...D.tipsHamil.map(x => barisCerita(ceritaHamil(x), 'Sebaiknya mulai ' + tgl(new Date(u(D.profil.hpl) - x[0] * HARI).toISOString().slice(0, 10)))),
    el('h2', {}, 'Latihan yang bisa dimulai sekarang'), ...['c0', 'c9', 'c10', 'c4', 'd0', 'd1'].map(k => barisCerita(ceritaPelajaran(k))),
    el('details', {}, el('summary', {}, 'Lihat perkiraan jadwal setelah lahir'), p('Hanya gambaran, belum masuk ke Google Calendar.', 'redup'), el('ul', {}, D.rencana.map(r => el('li', {}, tgl(r.tanggal) + ': ' + r.judul)))),
    bisa('profil') ? el('details', {}, el('summary', {}, 'Ubah perkiraan lahir atau data'), formProfil()) : null,
    D.akun && !bisa('profil') ? el('button', {class: 'tombol kedua lebar', onclick: dlgAkun}, 'Akun dan kalender') : null].filter(Boolean);
}
function barisCerita(c, ket) {
  return el('button', {class: 'baris-cerita', onclick: () => putar(c)}, svg(G.buat(sampul(c), '', 'mini'), 'mini diam'),
    el('span', {}, el('b', {}, c.judul.replace('Persiapan: ', '').replace(/^./, z => z.toUpperCase())), el('span', {class: 'redup'}, (ket || c.layar.length + ' langkah') + (sudah(c) ? ', sudah dibaca' : ''))));
}
function hari() {
  const h = usia(), a = urut(D.agenda), masa = ceritaTips(D.tips.filter(y => y[0] <= h).pop()), utama = ceritaHariIni();
  const dini = D.profil.hpl && beda(D.profil.tanggalLahir, D.profil.hpl) > 21;
  const kini = a.filter(x => keadaan(x) === 'kini'), nanti = a.filter(x => keadaan(x) === 'nanti')[0], lewat = a.filter(x => keadaan(x) === 'lewat').length;
  const isi = D.cek.some(c => c.Tanggal === D.hariIni);
  return [
    kartuCerita(),
    dini ? el('div', {class: 'hasil t1'}, 'Bayi lahir lebih dari 3 minggu sebelum perkiraan. Jadwal di sini untuk bayi cukup bulan, jadi ikuti arahan dokter dan Buku KIA Khusus Bayi Kecil.') : null,
    kartuMinum(),
    !bisa('cekBayi') ? null : el('div', {class: 'kartu cek'}, el('div', {}, el('h3', {}, isi ? 'Cek bayi hari ini sudah diisi' : 'Cek bayi hari ini'), p('Suhu, napas, popok, dan tanda bahaya', 'redup')),
      el('button', {class: 'tombol' + (isi ? ' kedua' : ''), onclick: () => { tab = 'catat'; siapa = 'bayi'; hasil = null; tampil(); scrollTo(0, 0); }}, isi ? 'Isi lagi' : 'Isi cek')),
    utama.kode !== masa.kode ? [el('h2', {}, 'Panduan masa ini'), barisCerita(masa)] : null,
    el('h2', {}, 'Bisa dilakukan sekarang'), kini.length ? kini.map(kartuAgenda) : p('Tidak ada agenda untuk saat ini.', 'redup'),
    nanti ? [el('h2', {}, 'Berikutnya'), kartuAgenda(nanti)] : null,
    lewat ? el('div', {class: 'kartu'}, p(lewat + ' agenda sudah lewat waktunya. Cocokkan dengan Buku KIA atau dokumen Anda, lalu tandai yang sudah dilakukan.'), el('div', {class: 'baris'}, el('button', {class: 'tombol kedua', onclick: () => { tab = 'agenda'; tampil(); scrollTo(0, 0); }}, 'Lihat agenda'))) : null
  ].flat(2);
}
function catat() {
  return [el('div', {class: 'pilih ' + (bisa('cekIbu') ? 'empat' : 'tiga')}, [['bayi', 'Cek bayi'], ['minum', 'ASI perah'], ['ibu', 'Cek ibu'], ['tumbuh', 'Tumbuh']].filter(([k]) => (k !== 'ibu' || bisa('cekIbu')) && (k !== 'minum' || bisa('minum'))).map(([k, t]) => el('button', {'aria-pressed': String(siapa === k), onclick: () => { siapa = k; hasil = null; tampil(); }}, t))), ...(siapa === 'tumbuh' ? tumbuh() : siapa === 'minum' ? minum() : cek())];
}

/* ---- darurat dan panduan: terbuka tanpa internet setelah halaman pernah dibuka ---- */
function bukaDarurat() {
  const telp = (n, t) => el('a', {class: 'tombol merah', href: 'tel:' + n}, t);
  buka('Langkah darurat', el('div', {class: 'baris', style: 'margin-top:0'}, telp('119', 'Telepon 119'), D.profil.telepon ? telp(D.profil.telepon, 'Telepon dokter') : null),
    p('Lakukan langkahnya sambil meminta bantuan. Jangan menunda berangkat. Bila 119 tidak terhubung, langsung ke IGD terdekat.', 'redup'),
    ...DARURAT.map(([t, tanda, langkah, jangan, pergi, src], i) => {
      const g = GAMBAR_DARURAT[i] || [];
      return el('details', {}, el('summary', {}, t), p(tanda, 'redup'), el('ol', {}, langkah.map((x, n) => el('li', {}, x, g[n] && !['telepon', 'telepon_u', 'rewel', 'jamCatat', 'kartu', 'cuci', 'keluarga', 'popokSiap'].includes(g[n]) && g.indexOf(g[n]) === n ? svg(G.buat(g[n], x, tenang() ? 'diam' : 'gerak'), 'gbr-darurat' + (diam ? ' diam' : '')) : null))),
        el('div', {class: 'jangan'}, el('ul', {}, jangan.map(x => el('li', {}, x)))), p(pergi, 'pergi'), p('Sumber: ' + src, 'redup')); }),
    p('Bawa Buku KIA. Catat jam mulai, suhu, menyusu terakhir, dan popok terakhir. Tulisan ini tidak menggantikan pelatihan pertolongan pertama.', 'redup'));
}
function panduan() {
  const g = (a, h) => a.map(i => barisCerita(ceritaPelajaran(h + i)));
  return [el('button', {class: 'tombol merah lebar', onclick: () => bukaDarurat()}, 'Buka langkah darurat'), el('h2', {}, 'Cara merawat bayi'), ...g(URUTAN_CARA, 'c'), el('h2', {}, 'Panduan kesehatan'), ...g(PANDUAN.map((_, i) => i), 'g'),
    el('h2', {}, 'Latihan sebelum dibutuhkan'), ...Object.keys(GAMBAR_DARURAT).map(i => barisCerita(ceritaPelajaran('d' + i))),
    p('Untuk bayi cukup bulan yang sehat. Bayi prematur atau di bawah 2.500 gram memerlukan arahan khusus dokter dan Buku KIA Bayi Kecil. Alat ini tidak menggantikan pemeriksaan.', 'redup')];
}

/* ---- mulai ---- */
async function segarkan() {
  if (!TAUT || sibuk) return;
  try { D = await server('muat'); if (!$('#cerita').open && !$('#dlg').open) tampil(); }
  catch (e) { if (e.sesi) return; luring = true; if (D === KOSONG) { $('#isi').replaceChildren(el('div', {class: 'kartu'}, el('h3', {}, 'Data belum bisa dimuat'), p(e.message), el('div', {class: 'baris'}, el('button', {class: 'tombol', onclick: segarkan}, 'Coba lagi')))); } else { if (!$('#cerita').open && !$('#dlg').open) tampil(); kabar(e.message); } }
}
async function mulai() {
  const a = pecah(location.href), t = a.taut || simpan.ambil('taut', null);
  SERVER = a.server || cekServer(simpan.ambil('server', '')); if (a.server) { simpan.taruh('server', a.server); if (!a.taut) history.replaceState(null, '', location.pathname); }
  if (t && cekTaut(t.u, t.k)) pakaiTaut(t);
  const c = TAUT && simpan.ambil('data', null);
  if (c && c.profil) { D = Object.assign({}, KOSONG, c); const n = new Date(); D.hariIni = [n.getFullYear(), String(n.getMonth() + 1).padStart(2, '0'), String(n.getDate()).padStart(2, '0')].join('-'); }
  tampil(); await segarkan();
  if (a.buka === 'pesan' && Array.isArray(D.pesan) && TAUT && !D.menunggu) { history.replaceState(null, '', location.pathname); bukaPesan(); }
  else if (a.buka && cari(a.buka)) { history.replaceState(null, '', location.pathname); if (!$('#cerita').open) putar(cari(a.buka)); }
}
addEventListener('hashchange', mulai);
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'pesan-baru' && !$('#dlg').open && !$('#cerita').open && tab === 'hari') segarkan(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden || sibuk || $('#dlg').open || $('#cerita').open || tab === 'catat' || !(D.profil.tanggalLahir || D.profil.hpl) || document.querySelector('details[open]')) return;
  segarkan();
});
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.ready.then(r => setTimeout(() => r.active && r.active.postMessage('simpan-animasi'), 4000)).catch(() => {}); }
mulai();
