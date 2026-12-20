const express = require('express');
const bcrypt = require('bcryptjs');

const MAKS_GAGAL = 5;
const BLOKIR_MENIT = 10;
const percobaan = new Map();

const SANDI_BERSAMA = process.env.SANDI_BERSAMA;
if (!SANDI_BERSAMA) {
  console.error('GAGAL: SANDI_BERSAMA belum diatur di file .env atau environment server.');
  process.exit(1);
}
const HASH_BERSAMA = bcrypt.hashSync(SANDI_BERSAMA, 10);

function dibatasi(ip) {
  const d = percobaan.get(ip);
  if (!d) return false;
  if (d.sampai && d.sampai > Date.now()) return true;
  if (d.sampai && d.sampai <= Date.now()) percobaan.delete(ip);
  return false;
}

function catatGagal(ip) {
  const d = percobaan.get(ip) || { jumlah: 0 };
  d.jumlah += 1;
  if (d.jumlah >= MAKS_GAGAL) d.sampai = Date.now() + BLOKIR_MENIT * 60 * 1000;
  percobaan.set(ip, d);
}

module.exports = function (pool) {
  const router = express.Router();
  router.use(express.json());

  router.post('/login', (req, res) => {
    const ip = req.ip;
    if (dibatasi(ip)) {
      return res.status(429).json({ pesan: `Terlalu banyak percobaan. Coba lagi dalam ${BLOKIR_MENIT} menit.` });
    }

    const nama = String(req.body.username || '').trim().slice(0, 60);
    const password = String(req.body.password || '');
    if (!nama || !password) {
      return res.status(400).json({ pesan: 'Isi nama dan kata sandi.' });
    }

    if (!bcrypt.compareSync(password, HASH_BERSAMA)) {
      catatGagal(ip);
      return res.status(401).json({ pesan: 'Kata sandi salah.' });
    }

    percobaan.delete(ip);
    pool.query('INSERT INTO riwayat_login (nama, ip) VALUES (?, ?)', [nama, ip]).catch(console.error);
    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ pesan: 'Gagal membuat sesi. Coba lagi.' });
      req.session.user = { id: null, username: nama, nama: nama, peran: 'petugas' };
      res.json({ pesan: 'Berhasil masuk', user: req.session.user });
    });
  });

  router.post('/logout', (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('connect.sid');
      res.json({ pesan: 'Berhasil keluar' });
    });
  });

  router.get('/me', (req, res) => {
    if (!req.session.user) return res.status(401).json({ pesan: 'Belum masuk' });
    res.json(req.session.user);
  });

  return router;
};

module.exports.wajibLogin = function (req, res, next) {
  if (req.session && req.session.user) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ pesan: 'Silakan masuk dulu.' });
  res.redirect('/login.html');
};

// Pembatasan akses berdasarkan peran pengguna (RBAC)
module.exports.wajibPeran = function (...peranDiizinkan) {
  return function (req, res, next) {
    if (!req.session || !req.session.user) {
      if (req.path.startsWith('/api/')) return res.status(401).json({ pesan: 'Silakan masuk dulu.' });
      return res.redirect('/login.html');
    }
    if (!peranDiizinkan.includes(req.session.user.peran)) {
      return res.status(403).json({ pesan: 'Akses ditolak: peran akun tidak mencukupi.' });
    }
    next();
  };
};
