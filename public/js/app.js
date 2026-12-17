const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const api = async (url, body) => {
  const r = await fetch(url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || 'Terjadi kesalahan.');
  return j;
};

if ($('#tanggal')) $('#tanggal').textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

if ($('#sWarga')) api('/api/stats').then(s => {
  $('#sWarga').textContent = s.totalWarga.toLocaleString('id-ID');
  $('#sKK').textContent = s.totalKK.toLocaleString('id-ID');
  $('#sPindah').textContent = s.pindahBulanIni;
  $('#sMati').textContent = s.meninggalBulanIni;
});

if ($('#formCari')) $('#formCari').addEventListener('submit', async (e) => {
  e.preventDefault();
  const hasil = await api('/api/warga?q=' + encodeURIComponent($('#kataCari').value));
  $('#hasilCari').innerHTML = hasil.length
    ? '<div class="kartu" style="margin-bottom:14px">' + hasil.map(w => `<p><strong>${esc(w.nama)}</strong> · NIK ${esc(w.nik)} · ${w.status}</p>`).join('') + '</div>'
    : '<div class="pesan err">Data warga tidak ditemukan. Coba nama atau NIK lain.</div>';
});

document.querySelectorAll('[data-aksi]').forEach(el => el.addEventListener('click', async (e) => {
  e.preventDefault();
  const nama = (prompt('Masukkan nama warga yang meninggal:') || '').trim();
  if (!nama) return;
  try {
    const hasil = await api('/api/warga?status=aktif&q=' + encodeURIComponent(nama));
    if (!hasil.length) { alert('Warga aktif dengan nama tersebut tidak ditemukan.'); return; }

    let w = hasil[0];
    if (hasil.length > 1) {
      const tampil = hasil.slice(0, 10);
      const daftar = tampil.map((x, i) =>
        `${i + 1}. ${x.nama} - ${x.dusun || '-'}, RT ${x.rt || '-'}/RW ${x.rw || '-'}`).join('\n');
      const no = parseInt(prompt('Ditemukan beberapa warga. Ketik nomornya:\n\n' + daftar), 10);
      if (!no || no < 1 || no > tampil.length) return;
      w = tampil[no - 1];
    }

    if (!confirm('Tandai ' + w.nama + ' sebagai meninggal?')) return;
    await api('/api/kematian', { nik: w.nik });
    alert('Tersimpan.'); location.href = 'warga-meninggal.html';
  } catch (err) { alert(err.message); }
}));

const form = $('#formWarga');
if (form) {
  const pratinjau = () => {
    $('#pNama').textContent = form.nama.value.toUpperCase() || '-';
    $('#pNik').textContent = form.nik.value || '-';
    $('#pDusun').textContent = form.dusun.value || '-';
    $('#pRt').textContent = form.rt.value; $('#pRw').textContent = form.rw.value;
  };
  form.addEventListener('input', pratinjau); pratinjau();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const box = $('#pesan');
    try {
      const data = Object.fromEntries(new FormData(form));
        data.desa = getNamaDesa();
        delete data.desaLain;
        await api('/api/warga', data);
      box.className = 'pesan ok'; box.textContent = 'Data warga baru berhasil disimpan.';
      form.reset(); pratinjau();
    } catch (err) { box.className = 'pesan err'; box.textContent = err.message; }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// Halaman Catat Pindah Keluar
const fp = $('#formPindah');
if (fp) {
  const terpilih = new Map();
  let cache = {};
  const box = $('#pesan');
  const hariIni = () => new Date().toISOString().slice(0, 10);

  const tampilPilih = () => {
    $('#jumlahPilih').textContent = terpilih.size;
    $('#daftarPilih').innerHTML = terpilih.size
      ? [...terpilih.values()].map(w => `<div class="item">${esc(w.nama)} · ${esc(w.nik)}</div>`).join('')
      : '<p class="redup">Belum ada warga dipilih.</p>';
  };
  const muatRiwayat = async () => {
    const r = await api('/api/pindah');
    $('#riwayat').innerHTML = r.length
      ? '<div class="tabel-wrap"><table><tr><th>Tanggal</th><th>Nama</th><th>NIK</th><th>Tujuan</th><th>Alasan</th></tr>' +
        r.map(x => `<tr><td>${esc(x.tanggal)}</td><td>${esc(x.nama)}</td><td>${esc(x.nik)}</td><td>${esc(x.tujuan)}</td><td>${esc(x.alasan)}</td></tr>`).join('') + '</table></div>'
      : '<p class="redup">Belum ada catatan pindah keluar.</p>';
  };
  const cari = async () => {
    const q = $('#cariPindah').value.trim();
    if (!q) return;
    const hasil = await api('/api/warga?status=aktif&q=' + encodeURIComponent(q));
    cache = Object.fromEntries(hasil.map(w => [w.nik, w]));
    $('#hasilPindah').innerHTML = hasil.length
      ? hasil.map(w => `<label class="item"><input type="checkbox" value="${esc(w.nik)}" ${terpilih.has(w.nik) ? 'checked' : ''}> <span><strong>${esc(w.nama)}</strong> · NIK ${esc(w.nik)} · KK ${esc(w.noKK)} · ${esc(w.hubungan)}</span></label>`).join('')
      : '<p class="redup">Tidak ada warga aktif yang cocok.</p>';
  };

  $('#tombolCari').addEventListener('click', cari);
  $('#cariPindah').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); cari(); } });
  $('#hasilPindah').addEventListener('change', (e) => {
    const w = cache[e.target.value];
    if (!w) return;
    e.target.checked ? terpilih.set(w.nik, w) : terpilih.delete(w.nik);
    tampilPilih();
  });
  fp.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await api('/api/pindah', { ...Object.fromEntries(new FormData(fp)), niks: [...terpilih.keys()] });
      box.className = 'pesan ok'; box.textContent = r.jumlah + ' warga berhasil dicatat pindah keluar.';
      terpilih.clear(); tampilPilih(); $('#hasilPindah').innerHTML = '';
      fp.reset(); fp.tanggal.value = hariIni(); muatRiwayat();
    } catch (err) { box.className = 'pesan err'; box.textContent = err.message; }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  fp.tanggal.value = hariIni(); tampilPilih(); muatRiwayat();
}
