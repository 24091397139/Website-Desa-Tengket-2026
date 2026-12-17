const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

(async () => {
  const [username, password, nama, peran = 'admin'] = process.argv.slice(2);
  if (!username || !password || !nama) {
    console.log('Pemakaian: node buat-admin.js <username> <password> "<Nama>" [admin|petugas]');
    process.exit(1);
  }
  if (password.length < 8) {
    console.log('Kata sandi minimal 8 karakter.');
    process.exit(1);
  }

  const db = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sid_tenggket'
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