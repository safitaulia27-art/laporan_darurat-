const jwt = require('jsonwebtoken');

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Login admin diperlukan' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'change-this-secret');
    req.user = payload;
    next();
  } catch {
    res.status(401).json({ message: 'Sesi tidak valid atau sudah berakhir' });
  }
}

module.exports = { requireAdmin };
