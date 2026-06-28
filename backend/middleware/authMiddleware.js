// ============================================================
// middleware/authMiddleware.js
// ตรวจสอบ JWT token ก่อนให้เข้าถึง route ที่ต้อง login
// ถ้าผ่าน → ใส่ req.user ให้ route ถัดไปใช้ได้
// ============================================================
const jwt = require('jsonwebtoken')
const JWT_SECRET = process.env.JWT_SECRET || 'plan2fit_secret_key'

function authMiddleware(req, res, next) {
  // ดึง token จาก header: "Authorization: Bearer <token>"
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'ไม่มี token กรุณา login ก่อน' })
  }

  const token = authHeader.split(' ')[1]
  try {
    const decoded = jwt.verify(token, JWT_SECRET)
    req.user = decoded  // { userId, email }
    next()              // ผ่าน → ไป route ต่อไป
  } catch {
    return res.status(401).json({ error: 'Token หมดอายุหรือไม่ถูกต้อง' })
  }
}

module.exports = authMiddleware
