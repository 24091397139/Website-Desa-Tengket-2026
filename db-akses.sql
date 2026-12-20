-- =====================================================================
-- ATURAN AKSES DATABASE (PRINSIP HAK MINIMUM / LEAST PRIVILEGE)
-- Jalankan file ini SEKALI menggunakan akun root di phpMyAdmin / MySQL
-- setelah tabel selesai dibuat oleh schema.sql.
-- Ganti 'GANTI_PASSWORD_DB_YANG_KUAT' dengan password unik, lalu samakan
-- nilainya di file .env (DB_USER=sid_app, DB_PASS=..., DB_AUTO_INIT=false).
-- =====================================================================

-- 1. Buat akun khusus aplikasi (hanya bisa diakses dari localhost)
CREATE USER IF NOT EXISTS 'sid_app'@'localhost'
  IDENTIFIED BY 'GANTI_PASSWORD_DB_YANG_KUAT';

-- 2. Cabut semua hak lama agar dimulai dari nol
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'sid_app'@'localhost';

-- 3. Berikan HANYA hak minimum per tabel yang dibutuhkan server.js:
--    (Tanpa DELETE, DROP, ALTER, CREATE, maupun GRANT)
GRANT SELECT, INSERT, UPDATE ON `sid_Tenggket`.`penduduk`       TO 'sid_app'@'localhost';
GRANT SELECT, INSERT         ON `sid_Tenggket`.`mutasi_pindah`  TO 'sid_app'@'localhost';
GRANT SELECT, INSERT         ON `sid_Tenggket`.`kematian`       TO 'sid_app'@'localhost';
GRANT SELECT                 ON `sid_Tenggket`.`peristiwa`      TO 'sid_app'@'localhost';
GRANT SELECT, INSERT         ON `sid_Tenggket`.`riwayat_login`  TO 'sid_app'@'localhost';
GRANT SELECT                 ON `sid_Tenggket`.`users`          TO 'sid_app'@'localhost';

-- 4. Terapkan perubahan hak akses
FLUSH PRIVILEGES;

-- 5. Cara memeriksa aturan akses yang aktif:
SHOW GRANTS FOR 'sid_app'@'localhost';
