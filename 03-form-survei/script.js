'use strict';

const KUNCI = 'survei-rt-ryes';
const FOKUS = ['Denpasar', 'Gianyar'];
const el = id => document.getElementById(id);
const rp = n => 'Rp' + new Intl.NumberFormat('id-ID').format(Math.round(n));
const angka = n => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(n);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let data = muat();

function muat() {
  try { return JSON.parse(localStorage.getItem(KUNCI)) || []; } catch { return []; }
}
function simpan() {
  try { localStorage.setItem(KUNCI, JSON.stringify(data)); } catch { /* penyimpanan penuh/diblokir */ }
}
function kodeBaru() {
  return 'R' + String(data.reduce((m, d) => Math.max(m, parseInt(d.kode.slice(1), 10)), 0) + 1).padStart(3, '0');
}

// Aturan validasi per kolom
const aturan = {
  wilayah:     v => v ? '' : 'Pilih kabupaten/kota.',
  kecamatan:   v => v.trim().length >= 3 ? '' : 'Isi nama kecamatan (min. 3 huruf).',
  art:         v => Number.isInteger(+v) && +v >= 1 && +v <= 20 ? '' : 'Isi bilangan bulat 1–20.',
  umur:        v => Number.isInteger(+v) && +v >= 15 && +v <= 110 ? '' : 'Umur harus 15–110 tahun.',
  pendidikan:  v => v ? '' : 'Pilih pendidikan terakhir.',
  pengeluaran: v => v !== '' && +v >= 0 && +v <= 1e9 ? '' : 'Isi angka 0–1.000.000.000.'
};

function validasi(nama, nilai) {
  const pesan = aturan[nama](nilai);
  const input = el(nama);
  input.classList.toggle('bad', !!pesan);
  document.querySelector(`[data-for="${nama}"]`).textContent = pesan;
  return !pesan;
}

function render() {
  // Statistik atas
  const n = data.length;
  const rataART = n ? data.reduce((s, d) => s + d.art, 0) / n : 0;
  const rataKeluar = n ? data.reduce((s, d) => s + d.pengeluaran, 0) / n : 0;
  const rataPerKapita = n ? data.reduce((s, d) => s + d.pengeluaran / d.art, 0) / n : 0;
  el('stats').innerHTML = `
    <div class="stat"><span>Total responden</span><b>${n}</b></div>
    <div class="stat"><span>Rata-rata ART</span><b>${n ? angka(rataART) : '-'}</b></div>
    <div class="stat"><span>Rata-rata pengeluaran</span><b>${n ? rp(rataKeluar) : '-'}</b></div>
    <div class="stat"><span>Pengeluaran per kapita</span><b>${n ? rp(rataPerKapita) : '-'}</b></div>`;

  // Ringkasan wilayah
  const per = {};
  data.forEach(d => { per[d.wilayah] = (per[d.wilayah] || 0) + 1; });
  const daftar = Object.entries(per).sort((a, b) => b[1] - a[1]);
  const maks = daftar.length ? daftar[0][1] : 1;
  el('ringkasan').innerHTML = daftar.length
    ? daftar.map(([w, c]) => `<div class="ring-row ${FOKUS.includes(w) ? 'fokus' : ''}">
        <span>${esc(w)}</span><div class="ring-track"><div class="ring-bar" style="width:${(c / maks) * 100}%"></div></div><span>${c}</span></div>`).join('')
    : '<p class="kosong">Belum ada responden.</p>';

  // Tabel
  el('tabel').innerHTML = n
    ? data.map(d => `<tr><td>${esc(d.kode)}</td><td>${esc(d.wilayah)}</td><td>${esc(d.kecamatan)}</td>
        <td class="num">${d.art}</td><td class="num">${d.umur}</td><td>${esc(d.pendidikan)}</td>
        <td class="num">${rp(d.pengeluaran)}</td>
        <td><button class="hapus" data-kode="${esc(d.kode)}" aria-label="Hapus ${esc(d.kode)}">Hapus</button></td></tr>`).join('')
    : '<tr><td colspan="8" class="kosong">Data kosong. Isi formulir di atas atau pakai data contoh.</td></tr>';
}

el('form').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target;
  const nilai = {};
  let ok = true;
  Object.keys(aturan).forEach(k => {
    nilai[k] = f.elements[k].value;
    if (!validasi(k, nilai[k])) ok = false;
  });
  if (!ok) { const salah = f.querySelector('.bad'); if (salah) salah.focus(); return; }
  data.push({
    kode: kodeBaru(), wilayah: nilai.wilayah, kecamatan: nilai.kecamatan.trim(),
    art: +nilai.art, umur: +nilai.umur, pendidikan: nilai.pendidikan, pengeluaran: +nilai.pengeluaran
  });
  simpan(); render(); f.reset();
  el('wilayah').focus();
});

// Validasi saat pengguna keluar dari kolom
Object.keys(aturan).forEach(k => el(k).addEventListener('blur', () => validasi(k, el(k).value)));

el('tabel').addEventListener('click', e => {
  const kode = e.target.dataset && e.target.dataset.kode;
  if (!kode) return;
  data = data.filter(d => d.kode !== kode);
  simpan(); render();
});

el('hapusSemua').addEventListener('click', () => {
  if (data.length && confirm('Hapus semua data responden?')) { data = []; simpan(); render(); }
});

el('contoh').addEventListener('click', () => {
  const contoh = [
    ['Denpasar', 'Denpasar Barat', 4, 45, 'SMA/sederajat', 4200000],
    ['Denpasar', 'Denpasar Timur', 3, 38, 'Diploma/Sarjana', 5800000],
    ['Denpasar', 'Denpasar Utara', 5, 52, 'SMP/sederajat', 3600000],
    ['Gianyar', 'Ubud', 4, 47, 'SMA/sederajat', 3900000],
    ['Gianyar', 'Sukawati', 6, 55, 'SD/sederajat', 3100000],
    ['Gianyar', 'Blahbatuh', 3, 41, 'Diploma/Sarjana', 5200000],
    ['Gianyar', 'Tegallalang', 5, 60, 'Tidak/belum tamat SD', 2600000],
    ['Badung', 'Kuta Utara', 4, 36, 'SMA/sederajat', 4700000]
  ];
  contoh.forEach(([wilayah, kecamatan, art, umur, pendidikan, pengeluaran]) =>
    data.push({ kode: kodeBaru(), wilayah, kecamatan, art, umur, pendidikan, pengeluaran }));
  simpan(); render();
});

el('ekspor').addEventListener('click', () => {
  if (!data.length) { alert('Belum ada data untuk diunduh.'); return; }
  const kolom = ['kode', 'wilayah', 'kecamatan', 'art', 'umur', 'pendidikan', 'pengeluaran'];
  const sel = v => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [kolom.join(','), ...data.map(d => kolom.map(k => sel(d[k])).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'data-survei.csv' });
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
});

render();
