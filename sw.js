/* Naikkan angka VERSI setiap kali isi folder ini diubah. */
const VERSI = 'panduan-bayi-16';
const BERKAS = ['./', 'index.html', 'gaya.css', 'gerak.css', 'alamat.js', 'gambar.js', 'isi.js', 'cerita.js', 'app.js', 'manifest.json', 'ikon-192.png', 'ikon-512.png', 'huruf/baloo.woff2', 'huruf/atkinson-400.woff2', 'huruf/atkinson-700.woff2'];
const FILM = ['air', 'angkat', 'bahu', 'bahuTegak', 'bahuTegak_u', 'bahu_u', 'bawaKemasan', 'bedong1', 'bedong2', 'bedong3', 'bedongPinggul', 'bedongTangan', 'bicara', 'buaian', 'buaian_u', 'cuci', 'dagu', 'dagu_u', 'duaJempol', 'dudukSendawa', 'dudukSendawa_u', 'dukung', 'dukung_u', 'gendongBiru', 'gendongBiru_u', 'gendongKain', 'gendongKain_u', 'guling', 'hamil', 'hamil_u', 'ibu', 'jeda', 'jeda_u', 'keluarga', 'keluarga_u', 'kompres', 'kosong', 'kulit', 'kulitTopi', 'kulit_u', 'kuning', 'lap', 'lapar', 'letak', 'letak_u', 'lihatNapas', 'main', 'mandi', 'minum', 'miring', 'miringLap', 'napasBuatan', 'napasBuatan_u', 'pangkuan', 'pangkuan_u', 'perut', 'perut_u', 'popok', 'popokLap', 'popokSiap', 'pusat', 'rewel', 'sekamar', 'selesai', 'sendawaBahu', 'sudut45', 'suhu', 'susu', 'susuBaring', 'susuBaring_u', 'susuKetiak', 'susuKetiak_u', 'susuSilang', 'susuSilang_u', 'susu_u', 'tekanDada', 'tekanDada_u', 'tekanKasa', 'tekanPaha', 'tekanPaha_u', 'telepon', 'telepon_u', 'telungkupSendawa', 'telungkupSendawa_u', 'tengkurap', 'tepukPunggung', 'tepukPunggung_u', 'tidur', 'timbang', 'tolehTidur'].flatMap(n => ['poster/' + n + '.jpg', 'animasi/' + n + '.mp4']);
self.addEventListener('install', e => e.waitUntil(caches.open(VERSI).then(c => c.addAll(BERKAS.map(b => new Request(b, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('panduan-bayi-') && x !== VERSI).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// Animasi disimpan sesudah halaman tampil, supaya pembukaan pertama tetap cepat.
self.addEventListener('message', e => { if (e.data !== 'simpan-animasi') return; e.waitUntil(caches.open(VERSI).then(async c => { for (const f of FILM) if (!(await c.match(f))) { try { await c.add(f); } catch (x) { return; } } })); });
// Safari meminta video per potongan (Range), jadi potongan dibuat dari simpanan.
async function potong(req, r) {
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || ''); if (!m || r.status !== 200) return r;
  const b = await r.arrayBuffer(), a = Number(m[1]), z = m[2] ? Math.min(Number(m[2]), b.byteLength - 1) : b.byteLength - 1;
  if (a > z) return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + b.byteLength}});
  return new Response(b.slice(a, z + 1), {status: 206, headers: {'Content-Type': r.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${a}-${z}/${b.byteLength}`, 'Content-Length': String(z - a + 1), 'Accept-Ranges': 'bytes'}});
}
// Notifikasi pesan. HP hanya diketuk; isi pesannya diambil sendiri dari database keluarga.
self.addEventListener('push', e => e.waitUntil((async () => {
  let judul = 'Pesan keluarga', isi = 'Ada pesan baru. Ketuk untuk membuka.';
  try {
    const r = await (await caches.open('bayi90-sesi')).match('sesi'), t = r && await r.json(), batas = new AbortController(), w = setTimeout(() => batas.abort(), 12000);
    if (t) {
      const j = await (await fetch(t.u, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({k: t.k, aksi: 'pesanMuat', isi: {}}), signal: batas.signal})).json();
      const m = j.ok && j.data.pesan.filter(x => !x.saya).pop(); if (m) { judul = m.oleh; isi = m.isi; }
    }
    clearTimeout(w);
  } catch (x) {}
  await self.registration.showNotification(judul, {body: isi, icon: 'ikon-192.png', badge: 'ikon-192.png', tag: 'pesan', renotify: true, lang: 'id'});
  (await self.clients.matchAll({type: 'window'})).forEach(c => c.postMessage('pesan-baru'));
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil((async () => {
  const c = (await self.clients.matchAll({type: 'window', includeUncontrolled: true}))[0], u = new URL('./#buka=pesan', self.registration.scope).href;
  if (c) { try { await c.navigate(u); return await c.focus(); } catch (x) {} }
  await self.clients.openWindow(u);
})()); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSI).then(c => c.match(e.request.url, {ignoreSearch: true})).then(r => r ? potong(e.request, r) : fetch(e.request)));
});
