const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { requireAdmin } = require('../middleware');

const router = express.Router();

router.get('/petugas', requireAdmin, async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT u.id_user, u.nama_petugas, u.username, pp.id_posko
       FROM users u
       LEFT JOIN penugasan_petugas pp ON pp.id_user = u.id_user
       WHERE u.role = 'admin' AND u.status_akun = 'aktif'
       ORDER BY u.nama_petugas`
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'Username dan password wajib diisi' });
    const [rows] = await db.execute(
      'SELECT id_user, username, password, nama_petugas, role, status_akun FROM users WHERE username = ?',
      [username]
    );
    const user = rows[0];
    if (!user || user.status_akun !== 'aktif' || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Username atau password salah' });
    }
    const token = jwt.sign(
      { id: user.id_user, username: user.username, role: user.role, name: user.nama_petugas },
      process.env.JWT_SECRET || 'change-this-secret',
      { expiresIn: '8h' }
    );
    res.json({ token, user: { id: user.id_user, username: user.username, name: user.nama_petugas, role: user.role } });
  } catch (error) {
    next(error);
  }
});

router.post('/register', requireAdmin, async (req, res, next) => {
  try {
    if (req.user.role !== 'superadmin') return res.status(403).json({ message: 'Hanya superadmin yang dapat membuat akun admin' });
    const { username, password, nama_petugas } = req.body;
    if (!username || !password || !nama_petugas) return res.status(400).json({ message: 'Semua data admin wajib diisi' });
    if (password.length < 8) return res.status(400).json({ message: 'Password minimal 8 karakter' });
    const [existing] = await db.execute('SELECT id_user FROM users WHERE username = ?', [username]);
    if (existing.length) return res.status(409).json({ message: 'Username sudah digunakan' });
    const hash = await bcrypt.hash(password, 12);
    const [result] = await db.execute(
      'INSERT INTO users (username, password, nama_petugas, role) VALUES (?, ?, ?, ?)',
      [username, hash, nama_petugas, 'admin']
    );
    res.status(201).json({ id: result.insertId, message: 'Registrasi admin berhasil' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
