// ============================================================
// DashboardPage.jsx
// หน้าภาพรวม — แสดง BMI, สัปดาห์นี้เล่นไป, Volume รวม
// และรายการท่าออกกำลังกายวันนี้พร้อมรูปภาพ
// ============================================================
import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import api from '../services/api'

export default function DashboardPage() {
  const [metrics,  setMetrics]  = useState(null)
  const [today,    setToday]    = useState([])
  const [splitName, setSplitName] = useState('')
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        // ดึงข้อมูล metrics และตารางวันนี้พร้อมกัน
        const [mRes, tRes] = await Promise.all([
          api.get('/dashboard/metrics'),
          api.get('/dashboard/today'),
        ])
        setMetrics(mRes.data)
        setToday(tRes.data.exercises)
        setSplitName(tRes.data.splitName)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <div style={styles.loading}>กำลังโหลด...</div>

  return (
    <div style={styles.wrapper}>
      <Sidebar active="ภาพรวม" />

      <main style={styles.main}>
        {/* ── Metric Cards ── */}
        <div style={styles.metricsRow}>
          <MetricCard label="BMI"            value={metrics?.bmi}       />
          <MetricCard label="สัปดาห์นี้เล่นไป"
            value={`${metrics?.doneThisWeek}`}
            sub={`/ ${metrics?.totalDays} วัน`}
          />
          <MetricCard label="Volume รวม"
            value={`${metrics?.totalVolumeK}k`}
            sub="กก."
          />
        </div>

        {/* ── ตารางวันนี้ ── */}
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>วันนี้ - {splitName}</h3>

          {today.length === 0 && (
            <p style={styles.empty}>วันนี้ไม่มีตารางออกกำลังกาย 🎉</p>
          )}

          {today.map((ex) => (
            <ExerciseRow key={ex.id} exercise={ex} />
          ))}
        </div>
      </main>
    </div>
  )
}

// ── Sub-components ───────────────────────────────────────────

function MetricCard({ label, value, sub }) {
  return (
    <div style={styles.metricCard}>
      <p style={styles.metricLabel}>{label}</p>
      <p style={styles.metricValue}>
        {value}
        {sub && <span style={styles.metricSub}>{sub}</span>}
      </p>
    </div>
  )
}

function ExerciseRow({ exercise }) {
  return (
    <div style={styles.exRow}>
      {/* รูปภาพท่าออกกำลังกาย */}
      <img
        src={exercise.imageUrl || '/placeholder-exercise.png'}
        alt={exercise.name}
        style={styles.exImg}
      />
      <div style={styles.exInfo}>
        <p style={styles.exName}>{exercise.name}</p>
        <p style={styles.exDetail}>
          {exercise.sets} sets &nbsp;&nbsp; {exercise.reps} reps
        </p>
      </div>
    </div>
  )
}

// ── Styles ───────────────────────────────────────────────────
const styles = {
  wrapper: {
    display: 'flex', minHeight: '100vh',
    background: '#111', color: '#fff', fontFamily: 'sans-serif',
  },
  main: { flex: 1, padding: '32px 40px' },
  loading: {
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    height: '100vh', background: '#111', color: '#fff', fontSize: 18,
  },
  metricsRow: {
    display: 'flex', gap: 40, marginBottom: 32,
  },
  metricCard: { flex: 1 },
  metricLabel: { color: '#888', fontSize: 14, marginBottom: 4 },
  metricValue: { color: '#fff', fontSize: 36, fontWeight: 800 },
  metricSub:   { fontSize: 16, fontWeight: 400, color: '#ccc', marginLeft: 4 },
  card: {
    background: '#1E1E1E', borderRadius: 16, padding: '24px 32px',
  },
  cardTitle: { color: '#fff', fontSize: 18, fontWeight: 700, marginBottom: 20 },
  empty: { color: '#888', fontSize: 14 },
  exRow: {
    display: 'flex', alignItems: 'center', gap: 20,
    padding: '16px 0', borderBottom: '1px solid #2A2A2A',
  },
  exImg: {
    width: 80, height: 80, objectFit: 'contain',
    background: '#2A2A2A', borderRadius: 8, flexShrink: 0,
  },
  exInfo: { flex: 1 },
  exName:   { color: '#fff', fontSize: 20, fontWeight: 700, marginBottom: 6 },
  exDetail: { color: '#aaa', fontSize: 15 },
}
