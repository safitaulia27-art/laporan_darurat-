CREATE DATABASE IF NOT EXISTS db_darurat
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE db_darurat;

CREATE TABLE IF NOT EXISTS users (
  id_user INT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL,
  password VARCHAR(255) NOT NULL,
  nama_petugas VARCHAR(100) NOT NULL,
  role ENUM('admin','superadmin') NOT NULL DEFAULT 'admin',
  status_akun ENUM('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_user),
  UNIQUE KEY uq_users_username (username)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS posko_damkar (
  id_posko INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama_posko VARCHAR(150) NOT NULL,
  wilayah VARCHAR(100) NOT NULL,
  nomor_telepon VARCHAR(20) NOT NULL,
  alamat VARCHAR(255) NOT NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  status ENUM('aktif','nonaktif') NOT NULL DEFAULT 'aktif',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_posko),
  KEY idx_posko_wilayah_status (wilayah, status),
  UNIQUE KEY uq_posko_wilayah (wilayah),
  KEY idx_posko_coordinate (latitude, longitude)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS penugasan_petugas (
  id_user INT UNSIGNED NOT NULL,
  id_posko INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_user),
  KEY idx_penugasan_posko (id_posko),
  CONSTRAINT fk_penugasan_user FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_penugasan_posko FOREIGN KEY (id_posko) REFERENCES posko_damkar(id_posko) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS laporan (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  kode_laporan VARCHAR(20) NOT NULL,
  id_posko INT UNSIGNED DEFAULT NULL,
  id_user INT UNSIGNED DEFAULT NULL,
  lokasi TEXT NOT NULL,
  latitude DECIMAL(10,7) DEFAULT NULL,
  longitude DECIMAL(10,7) DEFAULT NULL,
  telepon VARCHAR(20) NOT NULL,
  nama_pelapor VARCHAR(100) DEFAULT NULL,
  jenis_kasus ENUM('Kebakaran Gedung','Kebakaran Hutan/Lahan','Kebakaran Kendaraan','Kebocoran Gas','Penanganan Darurat Lainnya') NOT NULL,
  catatan TEXT NOT NULL,
  foto VARCHAR(255) DEFAULT NULL,
  video VARCHAR(255) DEFAULT NULL,
  status ENUM('Menunggu Respon','Sedang Diverifikasi','Diterima','Dalam Penanganan','Selesai','Ditolak') NOT NULL DEFAULT 'Menunggu Respon',
  status_verifikasi ENUM('belum_diverifikasi','terhubung','tidak_terhubung','divalidasi') NOT NULL DEFAULT 'belum_diverifikasi',
  hasil_verifikasi TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_laporan_kode (kode_laporan),
  KEY idx_laporan_status_created (status, created_at),
  KEY idx_laporan_verifikasi (status_verifikasi),
  KEY idx_laporan_posko (id_posko),
  KEY idx_laporan_coordinate (latitude, longitude),
  CONSTRAINT fk_laporan_posko FOREIGN KEY (id_posko) REFERENCES posko_damkar(id_posko) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_laporan_admin FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS riwayat_status_laporan (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_laporan INT UNSIGNED NOT NULL,
  id_user INT UNSIGNED DEFAULT NULL,
  status VARCHAR(50) NOT NULL,
  catatan TEXT DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_riwayat_laporan (id_laporan, created_at),
  CONSTRAINT fk_riwayat_laporan FOREIGN KEY (id_laporan) REFERENCES laporan(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_riwayat_admin FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notifikasi (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_laporan INT UNSIGNED NOT NULL,
  id_user INT UNSIGNED DEFAULT NULL,
  judul VARCHAR(150) NOT NULL,
  pesan TEXT NOT NULL,
  dibaca TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifikasi_admin (id_user, dibaca, created_at),
  KEY idx_notifikasi_laporan (id_laporan),
  CONSTRAINT fk_notifikasi_laporan FOREIGN KEY (id_laporan) REFERENCES laporan(id) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_notifikasi_admin FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

INSERT INTO users (username, password, nama_petugas, role)
VALUES ('admin', '$2b$10$EwLuz3l4VWQucaMQCELmtehAFIg2QYSVPjgLWNuteRXXsclQeTTJW', 'Administrator Damkar Babel', 'superadmin')
ON DUPLICATE KEY UPDATE username=VALUES(username);

INSERT INTO posko_damkar (nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude)
SELECT 'UPT Damkar Kota Pangkalpinang','Kota Pangkalpinang','0717-432725','Jl. Merdeka, Pangkalpinang',-2.1316000,106.1169300
WHERE NOT EXISTS (SELECT 1 FROM posko_damkar WHERE wilayah='Kota Pangkalpinang');
INSERT INTO posko_damkar (nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude)
SELECT 'UPT Damkar Kabupaten Bangka','Kabupaten Bangka','0717-922255','Jl. Sungai Liat, Sungai Liat',-1.8620000,106.1210000
WHERE NOT EXISTS (SELECT 1 FROM posko_damkar WHERE wilayah='Kabupaten Bangka');
INSERT INTO posko_damkar (nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude)
SELECT 'UPT Damkar Kabupaten Bangka Barat','Kabupaten Bangka Barat','0716-22118','Jl. Kota Muntok, Muntok',-2.0675000,105.1510000
WHERE NOT EXISTS (SELECT 1 FROM posko_damkar WHERE wilayah='Kabupaten Bangka Barat');
INSERT INTO posko_damkar (nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude)
SELECT 'UPT Damkar Kabupaten Bangka Selatan','Kabupaten Bangka Selatan','0718-922202','Jl. Toboali, Toboali',-2.9940000,106.4430000
WHERE NOT EXISTS (SELECT 1 FROM posko_damkar WHERE wilayah='Kabupaten Bangka Selatan');
INSERT INTO posko_damkar (nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude)
SELECT 'UPT Damkar Kabupaten Bangka Tengah','Kabupaten Bangka Tengah','0719-922111','Jl. Koba, Koba',-2.4860000,106.3950000
WHERE NOT EXISTS (SELECT 1 FROM posko_damkar WHERE wilayah='Kabupaten Bangka Tengah');
INSERT INTO posko_damkar (nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude)
SELECT 'UPT Damkar Kabupaten Belitung','Kabupaten Belitung','0719-22022','Jl. Tanjungpandan, Tanjungpandan',-2.7460000,107.6410000
WHERE NOT EXISTS (SELECT 1 FROM posko_damkar WHERE wilayah='Kabupaten Belitung');
INSERT INTO posko_damkar (nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude)
SELECT 'UPT Damkar Kabupaten Belitung Timur','Kabupaten Belitung Timur','0719-922333','Jl. Manggar, Manggar',-2.8830000,108.2670000
WHERE NOT EXISTS (SELECT 1 FROM posko_damkar WHERE wilayah='Kabupaten Belitung Timur');
