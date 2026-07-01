// ============================================================
// backend/index.js
// จุดเริ่มต้น Express server
// โหลด middleware และ routes ทั้งหมด
// ============================================================
const express    = require('express')
const cors       = require('cors')
require('dotenv').config()

const authRoutes      = require('./routes/auth')
const dashboardRoutes = require('./routes/dashboard')
const scheduleRoutes  = require('./routes/schedule')
const onboardRoutes = require('./routes/onboard')

const app = express()

// ── Middleware ───────────────────────────────────────────────
app.use(cors())          // อนุญาต React (localhost:5173) เรียกได้
app.use(express.json())  // แปลง JSON body ให้ใช้งานได้

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth',      authRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/schedule',  scheduleRoutes)
app.use('/api', onboardRoutes)

// ── Health check ─────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ message: 'Plan2Fit API พร้อมใช้งาน' })
})

// ── Start server ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log(`Server รันอยู่ที่ http://localhost:${PORT}`)
})
