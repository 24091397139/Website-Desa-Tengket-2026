CREATE DATABASE IF NOT EXISTS sid_tenggket CHARACTER SET utf8mb4;
USE sid_tenggket;

CREATE TABLE IF NOT EXISTS penduduk (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nik           CHAR(16) NOT NULL UNIQUE,
  no_kk         CHAR(16) NOT NULL,
  nama          VARCHAR(120) NOT NULL,
  jenis_kelamin ENUM('L','P') NOT NULL,
  tempat_lahir  VARCHAR(80),
  tanggal_lahir DATE NOT NULL,
  hubungan_kk   VARCHAR(30) NOT NULL DEFAULT 'Anak',
  jenis_daftar  ENUM('bayi','pindahan') NOT NULL DEFAULT 'bayi',
  dusun         VARCHAR(60),
  rt            VARCHAR(5),
  rw            VARCHAR(5),
  status        ENUM('aktif','pindah','meninggal') NOT NULL DEFAULT 'aktif',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_kk (no_kk),
  INDEX idx_nama (nama),
  INDEX idx_status (status)
);

CREATE TABLE IF NOT EXISTS mutasi_pindah (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  penduduk_id INT NOT NULL,
  tujuan      VARCHAR(255),
  alasan      VARCHAR(60),
  keterangan  VARCHAR(255),
  tanggal     DATE NOT NULL,
  FOREIGN KEY (penduduk_id) REFERENCES penduduk(id)
);

CREATE TABLE IF NOT EXISTS kematian (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  penduduk_id INT NOT NULL,
  tanggal     DATE NOT NULL,
  FOREIGN KEY (penduduk_id) REFERENCES penduduk(id)
);