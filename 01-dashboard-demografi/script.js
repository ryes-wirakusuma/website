'use strict';

// Data ilustrasi (BUKAN data resmi BPS). Ganti lewat fitur impor CSV.
const DATA_CONTOH = [
  { wilayah: 'Jembrana',   penduduk: 322000, luas: 841.8 },
  { wilayah: 'Tabanan',    penduduk: 461000, luas: 839.3 },
  { wilayah: 'Badung',     penduduk: 548000, luas: 418.5 },
  { wilayah: 'Gianyar',    penduduk: 515000, luas: 368.0 },
  { wilayah: 'Klungkung',  penduduk: 204000, luas: 315.0 },
  { wilayah: 'Bangli',     penduduk: 254000, luas: 520.8 },
  { wilayah: 'Karangasem', penduduk: 492000, luas: 839.5 },
  { wilayah: 'Buleleng',   penduduk: 791000, luas: 1365.9 },
  { wilayah: 'Denpasar',   penduduk: 726000, luas: 127.8 }
];
const FOKUS = ['denpasar', 'gianyar'];

let data = [...DATA_CONTOH];
const el = id => document.getElementById(id);
const fmt = n => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(n);

const nilai = (d, k) => k === 'kepadatan' ? d.penduduk / d.luas : d[k];
const isFokus = d => FOKUS.includes(d.wilayah.toLowerCase());

function render() {
  const kunci = el('indikator').value;
  const urut = [...data].sort((a, b) => nilai(b, kunci) - nilai(a, kunci));
  const maks = Math.max(...urut.map(d => nilai(d, kunci)));

  el('chart').innerHTML = urut.map(d => {
    const v = nilai(d, kunci);
    return `<div class="bar-row ${isFokus(d) ? 'fokus' : ''}" role="listitem">
      <span class="nama">${d.wilayah}</span>
      <div class="bar-track"><div class="bar" style="width:${(v / maks) * 100}%"></div></div>
      <span class="nilai">${fmt(v)}</span></div>`;
  }).join('');

  el('tabel').innerHTML = [...data].map(d => `<tr class="${isFokus(d) ? 'fokus' : ''}">
      <td>${d.wilayah}</td><td class="num">${fmt(d.penduduk)}</td>
      <td class="num">${fmt(d.luas)}</td><td class="num">${fmt(d.penduduk / d.luas)}</td></tr>`).join('');

  const total = data.reduce((s, d) => s + d.penduduk, 0);
  const luasTotal = data.reduce((s, d) => s + d.luas, 0);
  const terpadat = [...data].sort((a, b) => nilai(b, 'kepadatan') - nilai(a, 'kepadatan'))[0];
  const fokusData = data.filter(isFokus);
  const porsiFokus = fokusData.reduce((s, d) => s + d.penduduk, 0) / total * 100;

  el('stats').innerHTML = `
    <div class="stat"><span>Total penduduk</span><b>${fmt(total)}</b></div>
    <div class="stat"><span>Total luas (km²)</span><b>${fmt(luasTotal)}</b></div>
    <div class="stat"><span>Kepadatan rata-rata</span><b>${fmt(total / luasTotal)}</b></div>
    <div class="stat"><span>Terpadat</span><b>${terpadat.wilayah}</b></div>
    <div class="stat"><span>Porsi Denpasar + Gianyar</span><b>${fmt(porsiFokus)}%</b></div>`;
}

function parseCSV(teks) {
  const hasil = [];
  const baris = teks.split(/\r?\n/).map(b => b.trim()).filter(Boolean);
  baris.forEach((b, i) => {
    const kol = b.split(/[,;\t]/).map(k => k.trim());
    if (i === 0 && isNaN(parseFloat(kol[1]))) return; // lewati header
    if (kol.length < 3) throw new Error(`Baris ${i + 1}: butuh 3 kolom (wilayah, penduduk, luas).`);
    const penduduk = Number(kol[1].replace(/\./g, ''));
    const luas = Number(kol[2].replace(',', '.'));
    if (!kol[0] || !(penduduk > 0) || !(luas > 0))
      throw new Error(`Baris ${i + 1}: nilai penduduk dan luas harus angka positif.`);
    hasil.push({ wilayah: kol[0], penduduk, luas });
  });
  if (!hasil.length) throw new Error('Tidak ada data yang terbaca.');
  return hasil;
}

function csvDariData() {
  return 'wilayah,penduduk,luas\n' + data.map(d => `${d.wilayah},${d.penduduk},${d.luas}`).join('\n');
}

el('indikator').addEventListener('change', render);
el('terapkan').addEventListener('click', () => {
  try { data = parseCSV(el('csv').value); el('csvErr').textContent = ''; render(); }
  catch (e) { el('csvErr').textContent = e.message; }
});
el('reset').addEventListener('click', () => {
  data = [...DATA_CONTOH]; el('csv').value = csvDariData(); el('csvErr').textContent = ''; render();
});

el('csv').value = csvDariData();
render();
