// ============================================================
// ScheduleEditorPage.jsx
// หน้าแก้ไขตาราง — sidebar เลือกวัน
// content: ตารางท่าพร้อมกล่อง Sets / Reps / น้ำหนัก
// ============================================================
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

export default function ScheduleEditorPage() {
  const navigate = useNavigate()
  const [days,        setDays]        = useState([])
  const [activeDay,   setActiveDay]   = useState(null)
  const [exercises,   setExercises]   = useState([])
  const [saving,      setSaving]      = useState(false)

  // โหลดรายการวัน
  useEffect(() => {
    api.get('/schedule/days').then((res) => {
      setDays(res.data)
      if (res.data.length > 0) setActiveDay(res.data[0])
    })
  }, [])

  // โหลดท่าออกกำลังกายเมื่อเปลี่ยนวัน
  useEffect(() => {
    if (!activeDay) return
    api.get(`/schedule/${activeDay.id}/exercises`).then((res) => {
      setExercises(res.data)
    })
  }, [activeDay])

  // อัปเดตค่าใน state เมื่อผู้ใช้แก้ไข
  const handleChange = (exId, field, value) => {
    setExercises((prev) =>
      prev.map((ex) =>
        ex.id === exId ? { ...ex, [field]: Number(value) } : ex
      )
    )
  }

  // บันทึกทั้งหมด
  const handleSave = async () => {
    setSaving(true)
    try {
      await Promise.all(
        exercises.map((ex) =>
          api.patch(`/schedule/exercise/${ex.id}`, {
            sets:   ex.sets,
            reps:   ex.reps,
            weight: ex.weight,
          })
        )
      )
      alert('บันทึกสำเร็จ!')
    } catch {
      alert('เกิดข้อผิดพลาด')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={styles.wrapper}>
      {/* ── Sidebar วัน ── */}
      <aside style={styles.sidebar}>
        {days.map((d) => (
          <div
            key={d.id}
            style={activeDay?.id === d.id ? styles.dayActive : styles.dayItem}
            onClick={() => setActiveDay(d)}
          >
            {d.dayName}
          </div>
        ))}
        <button style={styles.btnAddDay}>+ เพิ่มวัน</button>
        <button style={styles.btnBack} onClick={() => navigate('/schedule')}>
          back
        </button>
      </aside>

      {/* ── Content ── */}
      <main style={styles.main}>
        {activeDay && (
          <>
            {/* Header */}
            <div style={styles.tableHeader}>
              <span style={styles.colName}>
                {activeDay.dayName} - {activeDay.split}
              </span>
              <span style={styles.colLabel}>Sets</span>
              <span style={styles.colLabel}>Reps</span>
              <span style={styles.colLabel}>น้ำหนัก</span>
            </div>

            {/* Exercise rows */}
            <div style={styles.card}>
              {exercises.map((ex) => (
                <ExerciseEditRow
                  key={ex.id}
                  exercise={ex}
                  onChange={handleChange}
                />
              ))}
            </div>

            {/* Save button */}
            <button
              style={styles.btnSave}
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'กำลังบันทึก...' : 'บันทึก'}
            </button>
          </>
        )}
      </main>
    </div>
  )
}

// ── Exercise Edit Row ────────────────────────────────────────
function ExerciseEditRow({ exercise, onChange }) {
  return (
    <div style={styles.exRow}>
      <span style={styles.exName}>{exercise.name}</span>

      {/* Sets */}
      <NumberBox
        value={exercise.sets}
        onChange={(v) => onChange(exercise.id, 'sets', v)}
      />
      {/* Reps */}
      <NumberBox
        value={exercise.reps}
        onChange={(v) => onChange(exercise.id, 'reps', v)}
      />
      {/* Weight */}
      <NumberBox
        value={exercise.weight}
        onChange={(v) => onChange(exercise.id, 'weight', v)}
      />
    </div>
  )
}

// กล่องตัวเลขมีกรอบ คลิกแล้วพิมพ์ได้
function NumberBox({ value, onChange }) {
  return (
    <input
      type="number"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={styles.numBox}
      min={0}
    />
  )
}

// ── Styles ───────────────────────────────────────────────────
const styles = {
  wrapper: {
    display: 'flex', minHeight: '100vh',
    background: '#111', color: '#fff', fontFamily: 'sans-serif',
  },
  sidebar: {
    width: 200, background: '#1A1A1A',
    padding: '24px 0', display: 'flex',
    flexDirection: 'column', gap: 0, flexShrink: 0,
  },
  dayItem: {
    padding: '16px 24px', fontSize: 18, fontWeight: 600,
    color: '#fff', cursor: 'pointer', borderRadius: 0,
  },
  dayActive: {
    padding: '16px 24px', fontSize: 18, fontWeight: 700,
    color: '#fff', cursor: 'pointer',
    background: '#2A2A2A', borderLeft: '4px solid #4CAF50',
  },
  btnAddDay: {
    margin: '20px 16px 0', background: 'transparent',
    color: '#fff', border: '1.5px solid #fff', borderRadius: 10,
    padding: '10px', fontSize: 14, cursor: 'pointer',
  },
  btnBack: {
    margin: '12px 16px 0', background: 'transparent',
    color: '#fff', border: '1.5px solid #fff', borderRadius: 10,
    padding: '10px', fontSize: 14, cursor: 'pointer',
    marginTop: 'auto',
  },
  main: { flex: 1, padding: '28px 40px' },
  tableHeader: {
    display: 'flex', alignItems: 'center',
    padding: '0 24px 16px', gap: 0,
  },
  colName:  { flex: 1, fontWeight: 700, fontSize: 18 },
  colLabel: { width: 100, textAlign: 'center', color: '#aaa', fontWeight: 700, fontSize: 16 },
  card: {
    background: '#2A2A2A', borderRadius: 12, overflow: 'hidden',
  },
  exRow: {
    display: 'flex', alignItems: 'center',
    padding: '18px 24px', borderBottom: '1px solid #3A3A3A', gap: 0,
  },
  exName: { flex: 1, fontSize: 18, fontWeight: 700 },
  numBox: {
    width: 80, textAlign: 'center', background: 'transparent',
    border: '1.5px solid #888', borderRadius: 8, color: '#fff',
    fontSize: 18, fontWeight: 700, padding: '8px',
    marginRight: 20, outline: 'none',
  },
  btnSave: {
    marginTop: 20, background: '#4CAF50', color: '#000',
    border: 'none', borderRadius: 12, padding: '14px 40px',
    fontSize: 16, fontWeight: 700, cursor: 'pointer',
  },
}
