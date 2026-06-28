// ============================================================
// routes/auth.js
// POST /api/auth/register — สมัครสมาชิก
// POST /api/auth/login    — เข้าสู่ระบบ รับ JWT กลับไป
// ============================================================
const express = require('express')
const bcrypt  = require('bcrypt')
const jwt     = require('jsonwebtoken')
const { PrismaClient } = require('@prisma/client')

const router = express.Router()
const prisma = new PrismaClient()

const JWT_SECRET = process.env.JWT_SECRET || 'plan2fit_secret_key'

// ── Register ─────────────────────────────────────────────────
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, weight, height, age, gender } = req.body

    // เช็คว่า email ซ้ำไหม
    const exist = await prisma.user.findUnique({ where: { email } })
    if (exist) return res.status(400).json({ error: 'Email นี้มีผู้ใช้งานแล้ว' })

    // Hash password ก่อนบันทึก (ไม่เก็บ plain text)
    const hashed = await bcrypt.hash(password, 10)

    const user = await prisma.user.create({
      data: { email, password: hashed, name, weight, height, age, gender }
    })

    res.json({ message: 'สมัครสมาชิกสำเร็จ', userId: user.id })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Login ────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    // หา user จาก email
    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) return res.status(401).json({ error: 'ไม่พบผู้ใช้' })

    // เปรียบเทียบ password กับ hash
    const match = await bcrypt.compare(password, user.password)
    if (!match) return res.status(401).json({ error: 'รหัสผ่านไม่ถูกต้อง' })

    // สร้าง JWT token อายุ 7 วัน
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    )

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email }
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
