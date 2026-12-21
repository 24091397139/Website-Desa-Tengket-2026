// Backend SID Tenggket (Express + MySQL)
require('./env');
const express = require('express');
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const session = require('express-session');
const { wajibLogin } = require('./auth');

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  console.error('GAGAL: SESSION_SECRET belum diatur atau terlalu pendek (min. 32 karakter) di file .env.');
  process.exit(1);
}

// ====== PENGATURAN DATABASE (dibaca dari .env / environment server) ======
const DB_SSL = process.env.DB_SSL === 'true';
const cfg = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  port: Number(process.env.DB_PORT || 3306),
  ...(DB_SSL ? { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } } : {})
};
const DB_NAME = process.env.DB_NAME || 'sid_Tenggket';
const DB_AUTO_INIT = process.env.DB_AUTO_INIT !== 'false';
const PORT = Number(process.env.PORT || 3000);

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});
app.use(express.json());
app.get('/healthz', (req, res) => res.json({ status: 'ok' }));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.use('/api/auth', require('./auth')({ query: (...a) => pool.query(...a) }));

app.use((req, res, next) => {
  if (req.path === '/login.html' || req.path.startsWith('/css/') || req.path.startsWith('/js/')) return next();
  wajibLogin(req, res, next);
});
app.use(express.static(path.join(__dirname, 'public')));

let pool;
const hariIni = () => new Date().toISOString().slice(0, 10);
const ah = (fn) => (req, res) => fn(req, res).catch(err => {
  console.error(err);
  res.status(500).json({ error: 'Kesalahan database: ' + err.code });
});

// Ringkasan dashboard
app.get('/api/stats', ah(async (req, res) => {
  const [[a]] = await pool.query(
    `SELECT COUNT(*) AS totalWarga, COUNT(DISTINCT no_kk) AS totalKK FROM penduduk WHERE status='aktif'`);
  const [[p]] = await pool.query(
    `SELECT COUNT(*) AS n FROM mutasi_pindah WHERE DATE_FORMAT(tanggal,'%Y-%m') = DATE_FORMAT(CURDATE(),'%Y-%m')`);
  const [[k]] = await pool.query(
    `SELECT COUNT(*) AS n FROM kematian WHERE DATE_FORMAT(tanggal,'%Y-%m') = DATE_FORMAT(CURDATE(),'%Y-%m')`);
  res.json({ ...a, pindahBulanIni: p.n, meninggalBulanIni: k.n });
}));

// Cari warga (nama / NIK / No. KK), maks. 50 hasil
app.get('/api/warga', ah(async (req, res) => {
  const q = `%${req.query.q || ''}%`;
  const hanyaAktif = req.query.status === 'aktif' ? "AND status='aktif'" : '';
  const [rows] = await pool.query(
    `SELECT id, nik, no_kk AS noKK, nama, jenis_kelamin AS jk, tempat_lahir AS tempatLahir,
            tanggal_lahir AS tanggalLahir, hubungan_kk AS hubungan, dusun, rt, rw, status
     FROM penduduk WHERE (nama LIKE ? OR nik LIKE ? OR no_kk LIKE ?) ${hanyaAktif}
     ORDER BY nama LIMIT 50`, [q, q, q]);
  res.json(rows);
}));

// Daftar warga meninggal
app.get('/api/kematian', ah(async (req, res) => {
  const q = `%${req.query.q || ''}%`;
  const [rows] = await pool.query(
    `SELECT k.id, p.nik, p.nama, p.jenis_kelamin AS jk, p.tanggal_lahir AS tanggalLahir,
            p.desa, p.dusun, p.rt, p.rw, k.tanggal
     FROM kematian k JOIN penduduk p ON p.id = k.penduduk_id
     WHERE (p.nama LIKE ? OR p.nik LIKE ?)
     ORDER BY k.tanggal DESC, k.id DESC LIMIT 200`, [q, q]);
  res.json(rows);
}));

// Tambah warga baru
app.post('/api/warga', ah(async (req, res) => {
  const w = req.body;
  if (!/^\d{16}$/.test(w.nik || '')) return res.status(400).json({ error: 'NIK harus 16 digit angka.' });
  if (!/^\d{16}$/.test(w.noKK || '')) return res.status(400).json({ error: 'No. KK harus 16 digit angka.' });
  if (!w.nama || !w.tanggalLahir) return res.status(400).json({ error: 'Nama dan tanggal lahir wajib diisi.' });
  try {
    const [r] = await pool.query(
      `INSERT INTO penduduk (nik, no_kk, nama, jenis_kelamin, tempat_lahir, tanggal_lahir,
                             hubungan_kk, jenis_daftar, desa, dusun, rt, rw)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [w.nik, w.noKK, w.nama.trim().toUpperCase(), w.jk === 'P' ? 'P' : 'L', w.tempatLahir || null,
       w.tanggalLahir, w.hubungan || 'Anak', w.jenis === 'pindahan' ? 'pindahan' : 'bayi',
       w.desa || null, w.dusun || null, w.rt || null, w.rw || null]);
    res.status(201).json({ id: r.insertId });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'NIK sudah terdaftar.' });
    throw e;
  }
}));

// Catat pindah keluar (bisa beberapa anggota KK sekaligus)
app.post('/api/pindah', ah(async (req, res) => {
  const b = req.body;
  const niks = Array.isArray(b.niks) ? b.niks : [];
  if (!niks.length) return res.status(400).json({ error: 'Pilih minimal satu warga yang pindah.' });
  if (!b.tanggal) return res.status(400).json({ error: 'Tanggal pindah wajib diisi.' });
  if (!b.desa || !b.kabupaten) return res.status(400).json({ error: 'Alamat tujuan (desa/kelurahan dan kabupaten/kota) wajib diisi.' });
  const tujuan = [b.desa, b.kecamatan, b.kabupaten, b.provinsi].filter(Boolean).join(', ');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    for (const nik of niks) {
      const [[w]] = await conn.query(`SELECT id FROM penduduk WHERE nik=? AND status='aktif' FOR UPDATE`, [nik]);
      if (!w) { await conn.rollback(); return res.status(404).json({ error: `Warga aktif dengan NIK ${nik} tidak ditemukan.` }); }
      await conn.query(`UPDATE penduduk SET status='pindah' WHERE id=?`, [w.id]);
      await conn.query(
        `INSERT INTO mutasi_pindah (penduduk_id, tujuan, alasan, keterangan, tanggal) VALUES (?,?,?,?,?)`,
        [w.id, tujuan, b.alasan || null, b.keterangan || null, b.tanggal]);
    }
    await conn.commit();
    res.json({ ok: true, jumlah: niks.length });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

// Riwayat pindah keluar terbaru
app.get('/api/pindah', ah(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT m.id, p.nik, p.nama, m.tujuan, m.alasan, m.tanggal
     FROM mutasi_pindah m JOIN penduduk p ON p.id = m.penduduk_id
     ORDER BY m.tanggal DESC, m.id DESC LIMIT 20`);
  res.json(rows);
}));

app.post('/api/kematian', ah(async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[w]] = await conn.query(`SELECT id FROM penduduk WHERE nik=? AND status='aktif' FOR UPDATE`, [req.body.nik]);
    if (!w) { await conn.rollback(); return res.status(404).json({ error: 'Warga aktif dengan NIK tersebut tidak ditemukan.' }); }
    await conn.query(`UPDATE penduduk SET status='meninggal' WHERE id=?`, [w.id]);
    await conn.query(`INSERT INTO kematian (penduduk_id, tanggal) VALUES (?,?)`, [w.id, req.body.tanggal || hariIni()]);
    await conn.commit();
    res.json({ ok: true });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

// ===== Buku Induk =====
app.get('/api/desa', ah(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT DISTINCT desa FROM penduduk WHERE desa IS NOT NULL AND desa <> '' ORDER BY desa`);
  res.json(rows.map(r => r.desa));
}));

app.get('/api/buku-induk', ah(async (req, res) => {
  const q = `%${req.query.q || ''}%`;
  const where = ['(nama LIKE ? OR nik LIKE ? OR no_kk LIKE ?)'];
  const args = [q, q, q];
  if (['aktif', 'pindah', 'meninggal'].includes(req.query.status)) { where.push('status = ?'); args.push(req.query.status); }
  if (req.query.desa) { where.push('desa = ?'); args.push(req.query.desa); }
  const [rows] = await pool.query(
    `SELECT id, nik, no_kk AS noKK, nama, jenis_kelamin AS jk, tempat_lahir AS tempatLahir,
            tanggal_lahir AS tanggalLahir, hubungan_kk AS hubungan, desa, dusun, rt, rw, status
     FROM penduduk WHERE ${where.join(' AND ')} ORDER BY nama LIMIT 500`, args);
  res.json(rows);
}));

// Ubah data warga
app.put('/api/warga/:id', ah(async (req, res) => {
  const w = req.body;
  if (!/^\d{16}$/.test(w.nik || '')) return res.status(400).json({ error: 'NIK harus 16 digit angka.' });
  if (!/^\d{16}$/.test(w.noKK || '')) return res.status(400).json({ error: 'No. KK harus 16 digit angka.' });
  if (!w.nama || !w.tanggalLahir) return res.status(400).json({ error: 'Nama dan tanggal lahir wajib diisi.' });
  try {
    const [r] = await pool.query(
      `UPDATE penduduk SET nik=?, no_kk=?, nama=?, jenis_kelamin=?, tempat_lahir=?, tanggal_lahir=?,
              hubungan_kk=?, desa=?, dusun=?, rt=?, rw=? WHERE id=?`,
      [w.nik, w.noKK, w.nama.trim().toUpperCase(), w.jk === 'P' ? 'P' : 'L', w.tempatLahir || null,
       w.tanggalLahir, w.hubungan || 'Anak', w.desa || null, w.dusun || null, w.rt || null, w.rw || null,
       req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ error: 'Warga tidak ditemukan.' });
    res.json({ ok: true });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'NIK sudah dipakai warga lain.' });
    throw e;
  }
}));

// ===== Pendataan Tahunan =====
app.get('/api/pendataan', ah(async (req, res) => {
  const tahun = Number(req.query.tahun) || new Date().getFullYear();
  const [desa] = await pool.query(
    `SELECT COALESCE(desa, '(Belum diisi)') AS desa, COUNT(*) AS total,
            SUM(diverifikasi_tahun = ?) AS selesai
     FROM penduduk WHERE status='aktif'
     GROUP BY COALESCE(desa, '(Belum diisi)') ORDER BY 1`, [tahun]);
  const [belum] = await pool.query(
    `SELECT id, nik, nama, desa, dusun, rt, rw FROM penduduk
     WHERE status='aktif' AND (diverifikasi_tahun IS NULL OR diverifikasi_tahun <> ?)
     ORDER BY nama LIMIT 200`, [tahun]);
  const [[k]] = await pool.query(
    `SELECT COUNT(*) AS n FROM penduduk WHERE status='aktif'
     AND (desa IS NULL OR dusun IS NULL OR rt IS NULL OR rw IS NULL OR tempat_lahir IS NULL)`);
  res.json({ tahun, desa, belum, belumLengkap: k.n });
}));

app.post('/api/pendataan/verifikasi', ah(async (req, res) => {
  const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).map(Number).filter(Boolean);
  const tahun = Number(req.body.tahun) || new Date().getFullYear();
  if (!ids.length) return res.status(400).json({ error: 'Pilih minimal satu warga.' });
  await pool.query(`UPDATE penduduk SET diverifikasi_tahun=? WHERE id IN (?) AND status='aktif'`, [tahun, ids]);
  res.json({ ok: true, jumlah: ids.length });
}));

// ===== Rekap & Ekspor =====
const JENIS_REKAP = ['warga', 'pindah', 'meninggal', 'peristiwa'];

async function ambilRekap(q, batas) {
  const jenis = JENIS_REKAP.includes(q.jenis) ? q.jenis : 'warga';
  const fmtTgl = /^\d{4}-\d{2}-\d{2}$/;
  const dari = fmtTgl.test(q.dari || '') ? q.dari : null;
  const sampai = fmtTgl.test(q.sampai || '') ? q.sampai : null;
  const w = [], args = [];
  const tambah = (cond, val) => { w.push(cond); args.push(val); };
  const where = () => (w.length ? 'WHERE ' + w.join(' AND ') : '');
  let judul, kolom, sql;

  if (jenis === 'warga') {
    judul = 'Data Warga';
    kolom = [['nik', 'NIK'], ['noKK', 'No. KK'], ['nama', 'Nama'], ['jk', 'JK'], ['tempatLahir', 'Tempat lahir'],
             ['tanggalLahir', 'Tanggal lahir'], ['hubungan', 'Status dalam KK'], ['desa', 'Desa'], ['dusun', 'Dusun'],
             ['rt', 'RT'], ['rw', 'RW'], ['status', 'Status']];
    if (['aktif', 'pindah', 'meninggal'].includes(q.status)) tambah('p.status = ?', q.status);
    if (q.desa) tambah('p.desa = ?', q.desa);
    if (dari) tambah('DATE(p.created_at) >= ?', dari);
    if (sampai) tambah('DATE(p.created_at) <= ?', sampai);
    sql = `SELECT p.nik, p.no_kk AS noKK, p.nama, p.jenis_kelamin AS jk, p.tempat_lahir AS tempatLahir,
                  p.tanggal_lahir AS tanggalLahir, p.hubungan_kk AS hubungan, p.desa, p.dusun, p.rt, p.rw, p.status
           FROM penduduk p ${where()} ORDER BY p.nama`;
  } else if (jenis === 'pindah') {
    judul = 'Pindah Keluar';
    kolom = [['tanggal', 'Tanggal pindah'], ['nama', 'Nama'], ['nik', 'NIK'], ['desa', 'Desa'], ['dusun', 'Dusun'],
             ['tujuan', 'Alamat tujuan'], ['alasan', 'Alasan'], ['keterangan', 'Keterangan']];
    if (q.desa) tambah('p.desa = ?', q.desa);
    if (dari) tambah('m.tanggal >= ?', dari);
    if (sampai) tambah('m.tanggal <= ?', sampai);
    sql = `SELECT m.tanggal, p.nama, p.nik, p.desa, p.dusun, m.tujuan, m.alasan, m.keterangan
           FROM mutasi_pindah m JOIN penduduk p ON p.id = m.penduduk_id ${where()}
           ORDER BY m.tanggal DESC, m.id DESC`;
  } else if (jenis === 'meninggal') {
    judul = 'Warga Meninggal';
    kolom = [['tanggal', 'Tanggal meninggal'], ['nama', 'Nama'], ['nik', 'NIK'], ['jk', 'JK'], ['tanggalLahir', 'Tanggal lahir'],
             ['desa', 'Desa'], ['dusun', 'Dusun'], ['rt', 'RT'], ['rw', 'RW']];
    if (q.desa) tambah('p.desa = ?', q.desa);
    if (dari) tambah('k.tanggal >= ?', dari);
    if (sampai) tambah('k.tanggal <= ?', sampai);
    sql = `SELECT k.tanggal, p.nama, p.nik, p.jenis_kelamin AS jk, p.tanggal_lahir AS tanggalLahir,
                  p.desa, p.dusun, p.rt, p.rw
           FROM kematian k JOIN penduduk p ON p.id = k.penduduk_id ${where()}
           ORDER BY k.tanggal DESC, k.id DESC`;
  } else {
    judul = 'Arsip Peristiwa';
    kolom = [['tanggalCatat', 'Tanggal catat'], ['namaPelapor', 'Nama pelapor'], ['alamatPelapor', 'Alamat pelapor'],
             ['namaPengurus', 'Nama pengurus'], ['alamatPengurus', 'Alamat pengurus'], ['keterangan', 'Keterangan'],
             ['tanggalPeristiwa', 'Tanggal peristiwa']];
    if (dari) tambah('tanggal_catat >= ?', dari);
    if (sampai) tambah('tanggal_catat <= ?', sampai);
    sql = `SELECT tanggal_catat AS tanggalCatat, nama_pelapor AS namaPelapor, alamat_pelapor AS alamatPelapor,
                  nama_pengurus AS namaPengurus, alamat_pengurus AS alamatPengurus, keterangan,
                  tanggal_peristiwa AS tanggalPeristiwa
           FROM peristiwa ${where()} ORDER BY tanggal_catat DESC, id DESC`;
  }

  const [[{ n }]] = await pool.query(`SELECT COUNT(*) AS n FROM (${sql}) t`, args);
  const [rows] = await pool.query(sql + (batas ? ` LIMIT ${Number(batas)}` : ''), args);
  return { jenis, judul, kolom: kolom.map(([key, label]) => ({ key, label })), total: n, rows };
}

app.get('/api/rekap/ringkasan', ah(async (req, res) => {
  const [[a]] = await pool.query(
    `SELECT SUM(status='aktif') AS aktif,
            COUNT(DISTINCT CASE WHEN status='aktif' THEN no_kk END) AS kk,
            SUM(status='pindah') AS pindah, SUM(status='meninggal') AS meninggal
     FROM penduduk`);
  res.json({ aktif: Number(a.aktif) || 0, kk: Number(a.kk) || 0,
             pindah: Number(a.pindah) || 0, meninggal: Number(a.meninggal) || 0 });
}));

app.get('/api/rekap', ah(async (req, res) => {
  res.json(await ambilRekap(req.query, 10));
}));

app.get('/api/rekap/unduh', ah(async (req, res) => {
  const r = await ambilRekap(req.query, null);
  const nama = `rekap-${r.jenis}-${hariIni()}`;

  if (req.query.format === 'csv') {
    const esc = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const baris = [r.kolom.map(k => esc(k.label)).join(',')]
      .concat(r.rows.map(x => r.kolom.map(k => esc(x[k.key])).join(',')));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${nama}.csv"`);
    return res.send('\uFEFF' + baris.join('\r\n'));
  }

  let ExcelJS;
  try { ExcelJS = require('exceljs'); }
  catch (e) { return res.status(500).send('Paket exceljs belum terpasang. Jalankan: npm install exceljs'); }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(r.judul);
  ws.columns = r.kolom.map(k => ({ header: k.label, key: k.key, width: 20 }));
  ws.getRow(1).font = { bold: true };
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  r.rows.forEach(x => ws.addRow(x));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${nama}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
}));

// Arsip laporan kelahiran & kematian (hasil impor spreadsheet)
app.get('/api/peristiwa', ah(async (req, res) => {
  const q = `%${req.query.q || ''}%`;
  const ket = ['Meninggal', 'Kelahiran'].includes(req.query.ket) ? req.query.ket : null;
  const [rows] = await pool.query(
    `SELECT id, tanggal_catat AS tanggalCatat, nama_pelapor AS namaPelapor,
            alamat_pelapor AS alamatPelapor, nama_pengurus AS namaPengurus,
            alamat_pengurus AS alamatPengurus, keterangan, tanggal_peristiwa AS tanggalPeristiwa
     FROM peristiwa
     WHERE (nama_pelapor LIKE ? OR nama_pengurus LIKE ? OR alamat_pelapor LIKE ? OR alamat_pengurus LIKE ?)
     ${ket ? 'AND keterangan = ?' : ''}
     ORDER BY tanggal_catat DESC, id DESC LIMIT 500`,
    ket ? [q, q, q, q, ket] : [q, q, q, q]);
  res.json(rows);
}));

// Buat database & tabel otomatis bila DB_AUTO_INIT=true, lalu jalankan server
(async () => {
  try {
    if (DB_AUTO_INIT) {
      const init = await mysql.createConnection({ ...cfg, multipleStatements: true });
      await init.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8').replace(/sid_Tenggket/gi, DB_NAME));
      await init.end();
    }
    pool = mysql.createPool({ ...cfg, database: DB_NAME, dateStrings: true, connectionLimit: 10 });
    if (DB_AUTO_INIT) {
      for (const [tbl, kol, tipe] of [
        ['mutasi_pindah', 'alasan', 'VARCHAR(60)'],
        ['mutasi_pindah', 'keterangan', 'VARCHAR(255)'],
        ['penduduk', 'desa', 'VARCHAR(100) NULL'],
        ['penduduk', 'diverifikasi_tahun', 'SMALLINT NULL']
      ]) {
        const [ada] = await pool.query(`SHOW COLUMNS FROM ${tbl} LIKE ?`, [kol]);
        if (!ada.length) await pool.query(`ALTER TABLE ${tbl} ADD COLUMN ${kol} ${tipe}`);
      }
    }
    app.listen(PORT, '0.0.0.0', () => console.log(`SID Tenggket berjalan di port ${PORT} (DB user: ${cfg.user}, SSL: ${DB_SSL}, auto-init: ${DB_AUTO_INIT})`));
  } catch (e) {
    console.error('\nGAGAL terhubung ke MySQL:', e.code || e.message);
    console.error('Pastikan MySQL aktif dan cek pengaturan DB_* di file .env / Environment Variables\n');
    process.exit(1);
  }
})();
