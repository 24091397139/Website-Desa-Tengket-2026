CREATE DATABASE IF NOT EXISTS sid_tenggket CHARACTER SET utf8mb4;
USE sid_tenggket;

CREATE TABLE IF NOT EXISTS penduduk (
  id                 INT AUTO_INCREMENT PRIMARY KEY,
  nik                CHAR(16) NOT NULL UNIQUE,
  no_kk              CHAR(16) NOT NULL,
  nama               VARCHAR(120) NOT NULL,
  jenis_kelamin      ENUM('L','P') NOT NULL,
  tempat_lahir       VARCHAR(80),
  tanggal_lahir      DATE NOT NULL,
  hubungan_kk        VARCHAR(30) NOT NULL DEFAULT 'Anak',
  jenis_daftar       ENUM('bayi','pindahan') NOT NULL DEFAULT 'bayi',
  desa               VARCHAR(100) NULL,
  dusun              VARCHAR(60),
  rt                 VARCHAR(5),
  rw                 VARCHAR(5),
  status             ENUM('aktif','pindah','meninggal') NOT NULL DEFAULT 'aktif',
  diverifikasi_tahun SMALLINT NULL,
  created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_kk (no_kk),
  INDEX idx_nama (nama),
  INDEX idx_status (status),
  INDEX idx_desa (desa)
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

CREATE TABLE IF NOT EXISTS peristiwa (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  tanggal_catat     DATE NULL,
  nama_pelapor      VARCHAR(120),
  alamat_pelapor    VARCHAR(255),
  nama_pengurus     VARCHAR(120),
  alamat_pengurus   VARCHAR(255),
  keterangan        VARCHAR(40),
  tanggal_peristiwa DATE NULL
);

CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(60) NOT NULL UNIQUE,
  nama          VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  peran         ENUM('admin','petugas') NOT NULL DEFAULT 'petugas',
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS riwayat_login (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  nama       VARCHAR(60) NOT NULL,
  ip         VARCHAR(64),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
