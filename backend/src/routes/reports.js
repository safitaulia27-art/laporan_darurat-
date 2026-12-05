const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { requireAdmin } = require('../middleware');

const router = express.Router();
const uploadDir = path.resolve(__dirname, '../../uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const prefix = file.mimetype.startsWith('image/') ? 'foto' : 'video';
    cb(null, `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}${path.extname(file.originalname).toLowerCase()}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|avif)$/.test(file.mimetype) || /^video\/(mp4|webm|quicktime)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Format foto atau video tidak didukung'));
  }
});
const mediaUpload = upload.fields([{ name: 'foto', maxCount: 1 }, { name: 'video', maxCount: 1 }]);

router.get('/track/:kode', async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT l.*, p.nama_posko, p.nomor_telepon AS telepon_posko
       FROM laporan l LEFT JOIN posko_damkar p ON p.id_posko=l.id_posko
       WHERE l.kode_laporan=?`,
      [req.params.kode]
    );
    if (!rows.length) return res.status(404).json({ message: 'Kode laporan tidak ditemukan' });
    const [history] = await db.execute(
      'SELECT status, catatan, created_at FROM riwayat_status_laporan WHERE id_laporan=? ORDER BY created_at DESC',
      [rows[0].id]
    );
    res.json({ report: rows[0], history });
  } catch (error) { next(error); }
});

router.post('/', mediaUpload, async (req, res, next) => {
  try {
    const { nama_pelapor, telepon, jenis_kasus, catatan, lokasi, latitude, longitude, id_posko } = req.body;
    if (!telepon || !jenis_kasus || !catatan || !lokasi) {
      return res.status(400).json({ message: 'Lokasi, telepon, jenis kejadian, dan catatan wajib diisi' });
    }
    const kode_laporan = `DMB-${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 90 + 10)}`;
    const foto = req.files?.foto?.[0]?.filename || null;
    const video = req.files?.video?.[0]?.filename || null;
    const [result] = await db.execute(
      `INSERT INTO laporan
       (kode_laporan,id_posko,lokasi,latitude,longitude,telepon,nama_pelapor,jenis_kasus,catatan,foto,video)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [kode_laporan, id_posko || null, lokasi, latitude || null, longitude || null, telepon, nama_pelapor || null, jenis_kasus, catatan, foto, video]
    );
    await db.execute(
      'INSERT INTO riwayat_status_laporan (id_laporan,status,catatan) VALUES (?,?,?)',
      [result.insertId, 'Menunggu Respon', 'Laporan diterima sistem dan menunggu verifikasi petugas']
    );
    await db.execute(
      'INSERT INTO notifikasi (id_laporan,judul,pesan) VALUES (?,?,?)',
      [result.insertId, 'Laporan darurat baru', `Laporan ${kode_laporan} membutuhkan verifikasi`]
    );
    res.status(201).json({ kode_laporan, message: 'Laporan berhasil dikirim. Simpan kode untuk memantau status.' });
  } catch (error) { next(error); }
});

router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const { status, search } = req.query;
    let sql = `SELECT l.*, p.nama_posko, p.nomor_telepon AS telepon_posko
               FROM laporan l LEFT JOIN posko_damkar p ON p.id_posko=l.id_posko`;
    const params = [];
    const filters = [];
    if (status) { filters.push('l.status=?'); params.push(status); }
    if (search) {
      filters.push('(l.kode_laporan LIKE ? OR l.telepon LIKE ? OR l.lokasi LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (filters.length) sql += ` WHERE ${filters.join(' AND ')}`;
    sql += ' ORDER BY l.created_at DESC';
    const [rows] = await db.execute(sql, params);
    res.json(rows);
  } catch (error) { next(error); }
});

router.patch('/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const { status, catatan, status_verifikasi, hasil_verifikasi, id_posko } = req.body;
    await db.execute(
      'UPDATE laporan SET status=?,status_verifikasi=COALESCE(?,status_verifikasi),hasil_verifikasi=COALESCE(?,hasil_verifikasi),id_posko=COALESCE(?,id_posko),id_user=? WHERE id=?',
      [status, status_verifikasi, hasil_verifikasi, id_posko, req.user.id, req.params.id]
    );
    await db.execute(
      'INSERT INTO riwayat_status_laporan (id_laporan,id_user,status,catatan) VALUES (?,?,?,?)',
      [req.params.id, req.user.id, status, catatan || 'Status laporan diperbarui oleh petugas']
    );
    res.json({ message: 'Status laporan diperbarui' });
  } catch (error) { next(error); }
});

module.exports = router;
