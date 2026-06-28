// ============================================================
// routes/schedule.js
// GET    /api/schedule           — ตารางทั้งหมดพร้อมท่า
// GET    /api/schedule/days      — รายการวัน (Editor sidebar)
// GET    /api/schedule/:id/exercises — ท่าของวันที่เลือก
// PATCH  /api/schedule/exercise/:id  — แก้ sets/reps/weight
// POST   /api/schedule/exercise      — เพิ่มท่าใหม่
// DELETE /api/schedule/exercise/:id  — ลบท่า
// ============================================================
const express = require('express')
const { PrismaClient } = require('@prisma/client')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()
const prisma = new PrismaClient()

// ทุก route ต้อง login
router.use(authMiddleware)

// ── GET /api/schedule ────────────────────────────────────────
// ดึงตารางทั้งหมดของ user พร้อม exercises แต่ละวัน
router.get('/', async (req, res) => {
  try {
    const schedule = await prisma.schedule.findMany({
      where:   { userId: req.user.userId },
      include: { exercises: true },
      orderBy: { id: 'asc' },
    })
    res.json(schedule)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── GET /api/schedule/days ───────────────────────────────────
// รายการวันสำหรับ Editor sidebar
router.get('/days', async (req, res) => {
  try {
    const days = await prisma.schedule.findMany({
      where:   { userId: req.user.userId },
      select:  { id: true, dayName: true, splitType: true },
      orderBy: { id: 'asc' },
    })
    res.json(days)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── GET /api/schedule/:id/exercises ─────────────────────────
// ท่าทั้งหมดของวันที่เลือก
router.get('/:id/exercises', async (req, res) => {
  try {
    const exercises = await prisma.exercise.findMany({
      where:   { scheduleId: Number(req.params.id) },
      orderBy: { id: 'asc' },
    })
    res.json(exercises)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── PATCH /api/schedule/exercise/:id ────────────────────────
// แก้ sets, reps, weight ของท่านั้น
router.patch('/exercise/:id', async (req, res) => {
  try {
    const { sets, reps, weight } = req.body
    const updated = await prisma.exercise.update({
      where: { id: Number(req.params.id) },
      data:  { sets, reps, weight },
    })
    res.json(updated)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── POST /api/schedule/exercise ──────────────────────────────
// เพิ่มท่าใหม่เข้าไปในวันที่กำหนด
router.post('/exercise', async (req, res) => {
  try {
    const { scheduleId, name, muscle, sets, reps, weight } = req.body
    const exercise = await prisma.exercise.create({
      data: {
        scheduleId: Number(scheduleId),
        name, muscle,
        sets:   sets   || 3,
        reps:   reps   || 10,
        weight: weight || 0,
      },
    })
    res.json(exercise)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── DELETE /api/schedule/exercise/:id ───────────────────────
// ลบท่าออกกำลังกาย
router.delete('/exercise/:id', async (req, res) => {
  try {
    await prisma.exercise.delete({
      where: { id: Number(req.params.id) },
    })
    res.json({ message: 'ลบสำเร็จ' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
