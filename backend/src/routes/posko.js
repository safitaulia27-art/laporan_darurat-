const express = require('express');
const db = require('../db');
const { requireAdmin } = require('../middleware');

const router = express.Router();

router.get('/admin/list', requireAdmin, async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*,
        (SELECT GROUP_CONCAT(u.nama_petugas ORDER BY u.nama_petugas SEPARATOR ', ')
         FROM penugasan_petugas pp
         JOIN users u ON u.id_user = pp.id_user
         WHERE pp.id_posko = p.id_posko AND u.status_akun = 'aktif') AS daftar_petugas,
        (SELECT GROUP_CONCAT(pp.id_user ORDER BY u.nama_petugas SEPARATOR ',')
         FROM penugasan_petugas pp
         JOIN users u ON u.id_user = pp.id_user
         WHERE pp.id_posko = p.id_posko AND u.status_akun = 'aktif') AS petugas_ids
       FROM posko_damkar p
       ORDER BY p.wilayah, p.nama_posko`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { wilayah, status = 'aktif' } = req.query;
    let sql = 'SELECT * FROM posko_damkar';
    const params = [];
    const filters = [];
    if (status) { filters.push('status = ?'); params.push(status); }
    if (wilayah) { filters.push('wilayah LIKE ?'); params.push(`%${wilayah}%`); }
    if (filters.length) sql += ` WHERE ${filters.join(' AND ')}`;
    sql += ' ORDER BY wilayah, nama_posko';
    const [rows] = await db.execute(sql, params);
    res.json(rows);
  } catch (error) { next(error); }
});

router.post('/nearest', async (req, res, next) => {
  try {
    const latitude = Number(req.body.latitude);
    const longitude = Number(req.body.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(400).json({ message: 'Koordinat lokasi diperlukan' });
    }
    const [rows] = await db.execute(
      `SELECT *, (6371 * acos(
        cos(radians(?)) * cos(radians(latitude)) * cos(radians(longitude) - radians(?))
        + sin(radians(?)) * sin(radians(latitude))
      )) AS jarak_km
      FROM posko_damkar WHERE status = 'aktif'
      HAVING jarak_km IS NOT NULL ORDER BY jarak_km LIMIT 1`,
      [latitude, longitude, latitude]
    );
    res.json(rows[0] || null);
  } catch (error) { next(error); }
});

router.post('/', requireAdmin, async (req, res, next) => {
  const connection = await db.getConnection();
  try {
    const { nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude, status = 'aktif', petugas_ids = [] } = req.body;
    if (!nama_posko || !wilayah || !nomor_telepon || !alamat || latitude == null || longitude == null) {
      return res.status(400).json({ message: 'Data posko belum lengkap' });
    }
    if (!Array.isArray(petugas_ids)) return res.status(400).json({ message: 'Daftar petugas tidak valid' });
    await connection.beginTransaction();
    const [result] = await connection.execute(
      'INSERT INTO posko_damkar (nama_posko,wilayah,nomor_telepon,alamat,latitude,longitude,status) VALUES (?,?,?,?,?,?,?)',
      [nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude, status]
    );
    await assignPetugas(connection, result.insertId, petugas_ids);
    await connection.commit();
    res.status(201).json({ id: result.insertId, message: 'Posko berhasil ditambahkan' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

router.put('/:id', requireAdmin, async (req, res, next) => {
  const connection = await db.getConnection();
  try {
    const { nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude, status, petugas_ids } = req.body;
    if (petugas_ids != null && !Array.isArray(petugas_ids)) {
      return res.status(400).json({ message: 'Daftar petugas tidak valid' });
    }
    await connection.beginTransaction();
    const [result] = await connection.execute(
      'UPDATE posko_damkar SET nama_posko=?,wilayah=?,nomor_telepon=?,alamat=?,latitude=?,longitude=?,status=? WHERE id_posko=?',
      [nama_posko, wilayah, nomor_telepon, alamat, latitude, longitude, status, req.params.id]
    );
    if (!result.affectedRows) {
      await connection.rollback();
      return res.status(404).json({ message: 'Posko tidak ditemukan' });
    }
    if (Array.isArray(petugas_ids)) await assignPetugas(connection, req.params.id, petugas_ids);
    await connection.commit();
    res.json({ message: 'Posko berhasil diperbarui' });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    await db.execute('UPDATE posko_damkar SET status = ? WHERE id_posko = ?', ['nonaktif', req.params.id]);
    res.json({ message: 'Posko dinonaktifkan' });
  } catch (error) { next(error); }
});

module.exports = router;

async function assignPetugas(connection, idPosko, petugasIds) {
  const ids = [...new Set(petugasIds.map(Number))];
  if (ids.some(id => !Number.isInteger(id) || id < 1)) {
    const error = new Error('Daftar petugas tidak valid');
    error.status = 400;
    throw error;
  }
  if (ids.length) {
    const placeholders = ids.map(() => '?').join(',');
    const [users] = await connection.execute(
      `SELECT id_user FROM users WHERE role='admin' AND status_akun='aktif' AND id_user IN (${placeholders})`,
      ids
    );
    if (users.length !== ids.length) {
      const error = new Error('Satu atau beberapa akun petugas tidak tersedia');
      error.status = 400;
      throw error;
    }
  }
  await connection.execute('DELETE FROM penugasan_petugas WHERE id_posko=?', [idPosko]);
  for (const id of ids) {
    await connection.execute(
      'INSERT INTO penugasan_petugas (id_user,id_posko) VALUES (?,?) ON DUPLICATE KEY UPDATE id_posko=VALUES(id_posko)',
      [id, idPosko]
    );
  }
}
