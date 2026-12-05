# Sistem Pelaporan Darurat Damkar Babel

Aplikasi React/Express untuk masyarakat dan petugas Damkar di Provinsi Kepulauan Bangka Belitung.

## Instalasi database

1. Jalankan Laragon dan pastikan MySQL aktif.
2. Import satu kali file `database.sql` dari phpMyAdmin atau terminal:

```powershell
C:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysql.exe -uroot -e "source C:/laragon/www/laporan_darurat/database.sql"
```

## Menjalankan aplikasi

Terminal backend:

```powershell
cd C:\laragon\www\laporan_darurat\backend
npm.cmd run dev
```

Terminal frontend:

```powershell
cd C:\laragon\www\laporan_darurat\frontend
npm.cmd run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:5000`

## Akun demo

- Username: `admin`
- Password: `admin123`

Ganti password dan `JWT_SECRET` sebelum penggunaan produksi.
