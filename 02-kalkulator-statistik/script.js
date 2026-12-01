'use strict';

const el = id => document.getElementById(id);
const fmt = n => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(n);

function bacaAngka(teks) {
  const token = teks.split(/[\s;]+/).filter(Boolean);
  const angka = [];
  for (const t of token) {
    const n = Number(t.replace(',', '.'));
    if (!Number.isFinite(n)) throw new Error(`"${t}" bukan angka yang valid.`);
    angka.push(n);
  }
  if (angka.length < 2) throw new Error('Masukkan minimal 2 angka.');
  return angka;
}

function kuantil(urut, p) {
  const pos = (urut.length - 1) * p;
  const bawah = Math.floor(pos);
  const sisa = pos - bawah;
  return urut[bawah] + (urut[bawah + 1] !== undefined ? sisa * (urut[bawah + 1] - urut[bawah]) : 0);
}

function modus(angka) {
  const hitung = new Map();
  angka.forEach(a => hitung.set(a, (hitung.get(a) || 0) + 1));
  const maks = Math.max(...hitung.values());
  if (maks === 1) return 'Tidak ada';
  return [...hitung].filter(([, c]) => c === maks).map(([v]) => fmt(v)).join(', ');
}

function statistik(angka) {
  const urut = [...angka].sort((a, b) => a - b);
  const n = urut.length;
  const jumlah = urut.reduce((s, x) => s + x, 0);
  const rata = jumlah / n;
  const varians = urut.reduce((s, x) => s + (x - rata) ** 2, 0) / (n - 1);
  const sd = Math.sqrt(varians);
  const q1 = kuantil(urut, 0.25), q3 = kuantil(urut, 0.75);
  return {
    n, jumlah, rata, median: kuantil(urut, 0.5), modus: modus(urut),
    min: urut[0], maks: urut[n - 1], rentang: urut[n - 1] - urut[0],
    varians, sd, q1, q3, iqr: q3 - q1, kv: rata !== 0 ? (sd / Math.abs(rata)) * 100 : NaN, urut
  };
}

function tampilHasil(s) {
  const item = [
    ['Jumlah data (n)', s.n], ['Jumlah', s.jumlah], ['Rata-rata', s.rata],
    ['Median', s.median], ['Modus', s.modus], ['Minimum', s.min], ['Maksimum', s.maks],
    ['Rentang', s.rentang], ['Varians', s.varians], ['Simpangan baku', s.sd],
    ['Q1', s.q1], ['Q3', s.q3], ['IQR', s.iqr],
    ['Koef. variasi (%)', Number.isNaN(s.kv) ? '-' : s.kv]
  ];
  el('hasil').innerHTML = '<div class="hasil-grid">' + item.map(([k, v]) =>
    `<div><span>${k}</span><b>${typeof v === 'number' ? fmt(v) : v}</b></div>`).join('') + '</div>';
}

function tampilHistogram(s) {
  const k = Math.max(3, Math.ceil(1 + 3.322 * Math.log10(s.n))); // aturan Sturges
  const lebar = s.rentang === 0 ? 1 : s.rentang / k;
  const kelas = Array.from({ length: k }, (_, i) => ({ dari: s.min + i * lebar, sampai: s.min + (i + 1) * lebar, c: 0 }));
  s.urut.forEach(x => {
    let i = s.rentang === 0 ? 0 : Math.floor((x - s.min) / lebar);
    kelas[Math.min(i, k - 1)].c++;
  });
  const W = 640, H = 280, m = { a: 20, b: 46, kiri: 36, kanan: 12 };
  const maksC = Math.max(...kelas.map(c => c.c));
  const bw = (W - m.kiri - m.kanan) / k;
  const tinggi = c => (c / maksC) * (H - m.a - m.b);
  let svg = `<svg class="histo" viewBox="0 0 ${W} ${H}" role="img" aria-label="Histogram distribusi frekuensi">`;
  svg += `<line x1="${m.kiri}" y1="${H - m.b}" x2="${W - m.kanan}" y2="${H - m.b}" stroke="#aab5c1"/>`;
  kelas.forEach((c, i) => {
    const x = m.kiri + i * bw, h = tinggi(c.c), y = H - m.b - h;
    svg += `<rect class="batang" x="${x + 2}" y="${y}" width="${bw - 4}" height="${h}"><title>${fmt(c.dari)} – ${fmt(c.sampai)}: ${c.c} data</title></rect>`;
    svg += `<text class="nilai" x="${x + bw / 2}" y="${y - 4}" text-anchor="middle">${c.c}</text>`;
    svg += `<text x="${x + bw / 2}" y="${H - m.b + 16}" text-anchor="middle">${fmt(c.dari)}</text>`;
  });
  svg += `<text x="${W / 2}" y="${H - 6}" text-anchor="middle">Batas bawah kelas (${k} kelas, aturan Sturges)</text></svg>`;
  el('histo').innerHTML = svg;
}

function hitung() {
  try {
    const s = statistik(bacaAngka(el('input').value));
    el('err').textContent = '';
    el('input').classList.remove('bad');
    tampilHasil(s);
    tampilHistogram(s);
  } catch (e) {
    el('err').textContent = e.message;
    el('input').classList.add('bad');
  }
}

el('hitung').addEventListener('click', hitung);
el('contoh').addEventListener('click', () => {
  el('input').value = '62 70 75 75 78 80 82 85 85 85 88 90 92 95 98 100 55 68 72 79';
  hitung();
});
el('bersih').addEventListener('click', () => {
  el('input').value = '';
  el('err').textContent = '';
  el('hasil').innerHTML = '<p class="sub">Belum ada data. Masukkan angka lalu tekan Hitung.</p>';
  el('histo').innerHTML = '<p class="sub">Histogram muncul setelah data dihitung.</p>';
});
