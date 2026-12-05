const express = require('express');
const db = require('../db');
const { requireAdmin } = require('../middleware');

const router = express.Router();
router.use(requireAdmin);

router.get('/stats', async (req, res, next) => {
  try {
    const [[summary]] = await db.execute(
      `SELECT
        COUNT(*) AS total,
        SUM(status='Menunggu Respon') AS menunggu,
        SUM(status='Dalam Penanganan') AS proses,
        SUM(status='Selesai') AS selesai
       FROM laporan`
    );
    const [category] = await db.execute(
      'SELECT jenis_kasus AS name, COUNT(*) AS value FROM laporan GROUP BY jenis_kasus ORDER BY value DESC'
    );
    const [daily] = await db.execute(
      `SELECT DATE(created_at) AS date, COUNT(*) AS value
       FROM laporan WHERE created_at >= DATE_SUB(CURRENT_DATE, INTERVAL 30 DAY)
       GROUP BY DATE(created_at) ORDER BY date`
    );
    const [wilayah] = await db.execute(
      `SELECT p.wilayah AS name, COUNT(l.id) AS value
       FROM posko_damkar p LEFT JOIN laporan l ON l.id_posko=p.id_posko
       GROUP BY p.wilayah ORDER BY value DESC`
    );
    res.json({ summary, category, daily, wilayah });
  } catch (error) { next(error); }
});

router.get('/notifications', async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      'SELECT * FROM notifikasi ORDER BY created_at DESC LIMIT 20'
    );
    res.json(rows);
  } catch (error) { next(error); }
});

module.exports = router;
