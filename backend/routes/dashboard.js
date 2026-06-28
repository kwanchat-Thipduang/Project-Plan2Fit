// ============================================================
// routes/dashboard.js
// GET /api/dashboard/metrics — BMI, วันที่ออก, Volume
// GET /api/dashboard/today   — ท่าออกกำลังกายวันนี้
// ============================================================
const express = require('express')
const { PrismaClient } = require('@prisma/client')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()
const prisma = new PrismaClient()

// ── GET /api/dashboard/metrics ───────────────────────────────
router.get('/metrics', authMiddleware, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId }
    })

    // คำนวณ BMI
    const h   = user.height / 100
    const bmi = (user.weight / (h * h)).toFixed(1)

    // นับ workout log สัปดาห์นี้
    const startOfWeek = new Date()
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay())
    startOfWeek.setHours(0, 0, 0, 0)

    const logs = await prisma.workoutLog.findMany({
      where: {
        userId:    req.user.userId,
        completed: true,
        date:      { gte: startOfWeek }
      }
    })

    // Volume รวม
    const totalVolume = logs.reduce((sum, l) => sum + l.totalVolume, 0)

    // จำนวนวันที่ต้องออกสัปดาห์นี้
    const schedule = await prisma.schedule.findMany({
      where: { userId: req.user.userId }
    })

    res.json({
      bmi,
      doneThisWeek: logs.length,
      totalDays:    schedule.length,
      totalVolumeK: (totalVolume / 1000).toFixed(1),
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── GET /api/dashboard/today ─────────────────────────────────
router.get('/today', authMiddleware, async (req, res) => {
  try {
    // หาวันในสัปดาห์ปัจจุบัน
    const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
    const today    = dayNames[new Date().getDay()]

    const schedule = await prisma.schedule.findFirst({
      where: { userId: req.user.userId, dayName: today },
      include: { exercises: true }
    })

    if (!schedule) {
      return res.json({ splitName: 'Rest Day', exercises: [] })
    }

    res.json({
      splitName: schedule.splitType,
      exercises: schedule.exercises,
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

module.exports = router


// ============================================================
// routes/schedule.js — ไฟล์นี้มี 2 router รวมกันเพื่อสะดวก
// GET    /api/schedule          — ดึงตารางทั้งหมด
// GET    /api/schedule/days     — รายการวัน (สำหรับ Editor sidebar)
// GET    /api/schedule/:id/exercises — ท่าของวันนั้น
// PATCH  /api/schedule/exercise/:id  — แก้ sets/reps/weight
// POST   /api/schedule/exercise      — เพิ่มท่าใหม่
// ============================================================
// (แยกไฟล์จริงได้ แต่รวมไว้ที่นี่เพื่อความสะดวก)
