require('./env');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

(async () => {
  const [username, password, nama, peran = 'admin'] = process.argv.slice(2);
  if (!username || !password || !nama) {
    console.log('Pemakaian: node admin.js <username> <password> "<Nama>" [admin|petugas]');
    process.exit(1);
  }
  if (!['admin', 'petugas'].includes(peran)) {
    console.log('Peran harus "admin" atau "petugas".');
    process.exit(1);
  }
  if (password.length < 8) {
    console.log('Kata sandi minimal 8 karakter.');
    process.exit(1);
  }

  const db = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'sid_Tenggket'
  });

  const hash = await bcrypt.hash(password, 10);
  await db.query(
    'INSERT INTO users (username, nama, password_hash, peran) VALUES (?, ?, ?, ?)',
    [username, nama, hash, peran]
  );
  console.log(`Akun "${username}" (${peran}) berhasil dibuat.`);
  await db.end();
})().catch((e) => {
  console.error('Gagal:', e.message);
  process.exit(1);
});
