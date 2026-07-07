// ============================================================
// routes/onboard.js
// POST /api/onboard       — รับข้อมูล → รัน algorithm → บันทึกตาราง
// GET  /api/user/profile  — ดึงข้อมูล user + เช็คว่า onboarded แล้วไหม
// ============================================================
const express = require('express')
const { PrismaClient } = require('@prisma/client')
const authMiddleware = require('../middleware/authMiddleware')
const { recommend }  = require('../../algorithm/algorithm')   // ตัวalgorithm module

const router = express.Router()
const prisma = new PrismaClient()

router.use(authMiddleware)

// ── GET /api/user/profile ────────────────────────────────────
// Frontend เรียกเพื่อเช็คว่าเคย onboard แล้วหรือยัง
router.get('/user/profile', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
    })
    if (!user) return res.status(404).json({ error: 'ไม่พบ user' })

    // ตรวจว่ามีตารางออกกำลังกายแล้วหรือยัง
    const scheduleCount = await prisma.schedule.count({
      where: { userId: req.user.userId },
    })

    res.json({
      ...user,
      password:   undefined,          // ไม่ส่ง password กลับไป
      onboarded:  scheduleCount > 0,  // true = มีตารางแล้ว → ไป dashboard
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── POST /api/onboard ────────────────────────────────────────
// รับข้อมูล onboarding → รัน algorithm → บันทึกตาราง + สร้าง pet
router.post('/onboard', async (req, res) => {
  try {
    const {
      weight, height, age, gender,
      goal, experience, daysPerWeek,
      activityLevel, equipment, sessionMinutes,
    } = req.body

    // อัปเดตข้อมูลร่างกายของ user
    await prisma.user.update({
      where: { id: req.user.userId },
      data:  { weight, height, age, gender },
    })

    // ── รัน Algorithm ─────────────────────────────────────────
    const result = recommend({
      weight, height, age, gender,
      activityLevel:  activityLevel  || 'moderate',
      goal,
      daysPerWeek:    Number(daysPerWeek),
      experience,
      equipment:      equipment      || ['barbell','dumbbell','cable','machine'],
      sessionMinutes: sessionMinutes || 60,
    })

    // ── ลบตารางเก่าถ้ามีอยู่ (กรณี onboard ใหม่) ────────────
    const oldSchedules = await prisma.schedule.findMany({
      where: { userId: req.user.userId },
    })
    if (oldSchedules.length > 0) {
      const oldIds = oldSchedules.map((s) => s.id)
      await prisma.exercise.deleteMany({
        where: { scheduleId: { in: oldIds } },
      })
      await prisma.schedule.deleteMany({
        where: { userId: req.user.userId },
      })
    }

    // ── บันทึกตารางใหม่จาก algorithm ─────────────────────────
    for (const day of result.schedule) {
      const schedule = await prisma.schedule.create({
        data: {
          userId:    req.user.userId,
          program:   result.program.name,
          dayName:   day.day,
          splitType: day.split,
        },
      })

      // บันทึกท่าออกกำลังกายของแต่ละวัน
      if (day.exercises.length > 0) {
        await prisma.exercise.createMany({
          data: day.exercises.map((ex) => ({
            scheduleId:       schedule.id,
            name:             ex.name,
            nameTH:           ex.nameTH   || ex.name,
            muscle:           ex.muscle[0] || 'general',
            sets:             ex.prescribedSets || 3,
            reps:             ex.prescribedReps || 10,
            weight:           0,
          })),
        })
      }
    }

    // ── สร้าง Pet ถ้ายังไม่มี ─────────────────────────────────
    const existingPet = await prisma.pet.findUnique({
      where: { userId: req.user.userId },
    })
    if (!existingPet) {
      await prisma.pet.create({
        data: {
          userId: req.user.userId,
          name:   'My Pet',
          stage:  'egg',
          xp:     0,
          streak: 0,
        },
      })
    }

    // ── ส่งผลลัพธ์กลับ ────────────────────────────────────────
    res.json({
      message:  'สร้างโปรแกรมสำเร็จ',
      program:  result.program.name,
      metrics:  result.metrics,
      schedule: result.schedule.map((d) => ({
        day:       d.day,
        split:     d.split,
        exercises: d.exercises.map((e) => e.name),
      })),
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
