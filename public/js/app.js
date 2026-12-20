const $ = (s) => document.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const api = async (url, body) => {
  const r = await fetch(url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Terjadi kesalahan.');
  return j;
};
const setAngka = (el, val) => {
  if (!el) return;
  if (window.glassCountUp) window.glassCountUp(el, val);
  else el.textContent = Number(val || 0).toLocaleString('id-ID');
};

if ($('#tanggal')) $('#tanggal').textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

// Dukungan ID lama (#sWarga) dan dashboard baru (#dTotalWarga)
if ($('#sWarga') || $('#dTotalWarga')) api('/api/stats').then(s => {
  if ($('#sWarga')) $('#sWarga').textContent = s.totalWarga.toLocaleString('id-ID');
  if ($('#sKK')) $('#sKK').textContent = s.totalKK.toLocaleString('id-ID');
  if ($('#sPindah')) $('#sPindah').textContent = s.pindahBulanIni;
  if ($('#sMati')) $('#sMati').textContent = s.meninggalBulanIni;

  setAngka($('#dTotalWarga'), s.totalWarga);
  setAngka($('#dTotalKK'), s.totalKK);
  setAngka($('#dPindah'), s.pindahBulanIni);
}).catch(() => {});

// Muat kemajuan pendataan tahunan untuk dashboard
if ($('#desaProgressList')) {
  const tahunIni = new Date().getFullYear();
  api('/api/pendataan?tahun=' + tahunIni).then(d => {
    const total = d.desa.reduce((a, x) => a + Number(x.total || 0), 0);
    const selesai = d.desa.reduce((a, x) => a + Number(x.selesai || 0), 0);
    const pct = total ? Math.round((selesai * 100) / total) : 0;

    if ($('#persenData')) $('#persenData').textContent = pct + '%';
    if ($('#barData')) requestAnimationFrame(() => { $('#barData').style.width = pct + '%'; });
    if ($('#ketData')) {
      $('#ketData').textContent = total
        ? `${selesai.toLocaleString('id-ID')} dari ${total.toLocaleString('id-ID')} warga aktif sudah diverifikasi (${tahunIni})`
        : 'Belum ada data warga aktif.';
    }
    setAngka($('#dKurang'), d.belumLengkap);
    if ($('#ketKurang') && Number(d.belumLengkap) > 0) {
      $('#ketKurang').textContent = `Ada ${Number(d.belumLengkap).toLocaleString('id-ID')} warga yang data desa, dusun, RT/RW, atau tempat lahirnya masih kosong.`;
    }

    const listEl = $('#desaProgressList');
    if (d.desa.length) {
      listEl.innerHTML = d.desa.slice(0, 6).map(x => {
        const t = Number(x.total || 0), s = Number(x.selesai || 0);
        const p = t ? Math.round((s * 100) / t) : 0;
        return `<div>
          <div class="pd-baris"><span><strong>${esc(x.desa)}</strong> <span class="redup">(${s}/${t})</span></span><b>${p}%</b></div>
          <div class="pd-mini"><div style="width:${p}%"></div></div>
        </div>`;
      }).join('');
    } else {
      listEl.innerHTML = '<p class="redup">Belum ada data desa untuk ditampilkan.</p>';
    }
  }).catch(() => {
    if ($('#ketData')) $('#ketData').textContent = 'Belum ada data';
  });
}

if ($('#formCari')) $('#formCari').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    const hasil = await api('/api/warga?q=' + encodeURIComponent($('#kataCari').value));
    $('#hasilCari').innerHTML = hasil.length
      ? '<div class="kartu" style="margin-bottom:16px"><h3 style="margin-bottom:10px">Hasil Pencarian (' + hasil.length + ')</h3><div class="hasil-cari-list">' +
        hasil.map(w => `<div class="hasil-cari-item"><div><strong>${esc(w.nama)}</strong><div class="redup" style="font-size:12px">NIK ${esc(w.nik)} · Dusun ${esc(w.dusun || '-')}</div></div><span class="status-pill ${esc(w.status)}">${esc(w.status)}</span></div>`).join('') +
        '</div></div>'
      : '<div class="pesan err" style="display:block">Data warga tidak ditemukan. Coba nama atau NIK lain.</div>';
  } catch (err) {
    $('#hasilCari').innerHTML = '<div class="pesan err" style="display:block">' + esc(err.message) + '</div>';
  }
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
    if (window.glassToast) window.glassToast('Data kematian berhasil disimpan.', 'ok');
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
      if (window.glassToast) window.glassToast('Data warga baru berhasil disimpan.', 'ok');
      form.reset(); pratinjau();
    } catch (err) {
      box.className = 'pesan err'; box.textContent = err.message;
      if (window.glassToast) window.glassToast(err.message, 'err');
    }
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
      ? [...terpilih.values()].map(w => `<div class="item"><strong>${esc(w.nama)}</strong> · ${esc(w.nik)}</div>`).join('')
      : '<p class="redup">Belum ada warga dipilih.</p>';
  };
  const muatRiwayat = async () => {
    try {
      const r = await api('/api/pindah');
      $('#riwayat').innerHTML = r.length
        ? '<div class="tabel-wrap"><table><thead><tr><th>Tanggal</th><th>Nama</th><th>NIK</th><th>Tujuan</th><th>Alasan</th></tr></thead><tbody>' +
          r.map(x => `<tr><td>${esc(x.tanggal)}</td><td><strong>${esc(x.nama)}</strong></td><td>${esc(x.nik)}</td><td>${esc(x.tujuan)}</td><td>${esc(x.alasan)}</td></tr>`).join('') + '</tbody></table></div>'
        : '<p class="redup">Belum ada catatan pindah keluar.</p>';
    } catch (e) {
      $('#riwayat').innerHTML = '<p class="redup">' + esc(e.message) + '</p>';
    }
  };
  const cari = async () => {
    const q = $('#cariPindah').value.trim();
    if (!q) return;
    try {
      const hasil = await api('/api/warga?status=aktif&q=' + encodeURIComponent(q));
      cache = Object.fromEntries(hasil.map(w => [w.nik, w]));
      $('#hasilPindah').innerHTML = hasil.length
        ? hasil.map(w => `<label class="item"><input type="checkbox" value="${esc(w.nik)}" ${terpilih.has(w.nik) ? 'checked' : ''}> <span><strong>${esc(w.nama)}</strong> · NIK ${esc(w.nik)} · KK ${esc(w.noKK)} · ${esc(w.hubungan)}</span></label>`).join('')
        : '<p class="redup">Tidak ada warga aktif yang cocok.</p>';
    } catch (err) {
      $('#hasilPindah').innerHTML = '<p class="redup">' + esc(err.message) + '</p>';
    }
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
      if (window.glassToast) window.glassToast(r.jumlah + ' warga dicatat pindah keluar.', 'ok');
      terpilih.clear(); tampilPilih(); $('#hasilPindah').innerHTML = '';
      fp.reset(); fp.tanggal.value = hariIni(); muatRiwayat();
    } catch (err) {
      box.className = 'pesan err'; box.textContent = err.message;
      if (window.glassToast) window.glassToast(err.message, 'err');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  fp.tanggal.value = hariIni(); tampilPilih(); muatRiwayat();
}
