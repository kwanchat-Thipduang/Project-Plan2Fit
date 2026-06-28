// ============================================================
// SchedulePage.jsx
// หน้าตารางออกกำลังกาย — แสดง column แต่ละวัน
// ปุ่มสลับ Push/Pull/Legs, Upper/Lower, Bro Split
// ปุ่ม "แก้ไข" ไปหน้า Editor
// ============================================================
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import api from '../services/api'

const PROGRAMS = ['Push/Pull/Legs', 'Upper/Lower', 'Bro Split']

export default function SchedulePage() {
  const navigate = useNavigate()
  const [program,  setProgram]  = useState('Push/Pull/Legs')
  const [schedule, setSchedule] = useState([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const res = await api.get('/schedule', { params: { program } })
        setSchedule(res.data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [program])

  return (
    <div style={styles.wrapper}>
      <Sidebar active="ตารางออกกำลังกาย" />

      <main style={styles.main}>
        {/* ── Program Toggle + ปุ่มแก้ไข ── */}
        <div style={styles.topRow}>
          <div style={styles.toggleGroup}>
            {PROGRAMS.map((p) => (
              <button
                key={p}
                style={program === p ? styles.toggleActive : styles.toggleBtn}
                onClick={() => setProgram(p)}
              >
                {p}
              </button>
            ))}
          </div>
          <button
            style={styles.btnEdit}
            onClick={() => navigate('/schedule/edit')}
          >
            แก้ไข
          </button>
        </div>

        {/* ── Weekly Grid ── */}
        {loading ? (
          <p style={{ color: '#888' }}>กำลังโหลด...</p>
        ) : (
          <div style={styles.grid}>
            {schedule.map((day) => (
              <DayColumn key={day.day} day={day} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

// ── Day Column ───────────────────────────────────────────────
function DayColumn({ day }) {
  const [showAll, setShowAll] = useState(false)
  const visible = showAll ? day.exercises : day.exercises.slice(0, 5)

  return (
    <div style={styles.dayCol}>
      <h3 style={styles.dayTitle}>
        {day.day} - {day.split}
      </h3>
      {visible.map((ex) => (
        <div key={ex.id} style={styles.exCell}>
          {ex.name}
        </div>
      ))}
      {day.exercises.length > 5 && !showAll && (
        <p style={styles.more} onClick={() => setShowAll(true)}>
          More...
        </p>
      )}
    </div>
  )
}

// ── Styles ───────────────────────────────────────────────────
const styles = {
  wrapper: {
    display: 'flex', minHeight: '100vh',
    background: '#111', color: '#fff', fontFamily: 'sans-serif',
  },
  main: { flex: 1, padding: '28px 32px', overflowX: 'auto' },
  topRow: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 24,
  },
  toggleGroup: { display: 'flex', gap: 12 },
  toggleBtn: {
    background: 'transparent', color: '#fff',
    border: '1.5px solid #fff', borderRadius: 24,
    padding: '8px 20px', fontSize: 15, cursor: 'pointer',
  },
  toggleActive: {
    background: 'transparent', color: '#fff',
    border: '2px solid #fff', borderRadius: 24,
    padding: '8px 20px', fontSize: 15, cursor: 'pointer',
    boxShadow: '0 0 0 2px #fff',
  },
  btnEdit: {
    background: '#4CAF50', color: '#000', fontWeight: 700,
    border: 'none', borderRadius: 24, padding: '10px 28px',
    fontSize: 15, cursor: 'pointer',
  },
  grid: {
    display: 'flex', gap: 16, minWidth: 'max-content',
  },
  dayCol: {
    background: '#2A2A2A', borderRadius: 12,
    minWidth: 220, overflow: 'hidden',
  },
  dayTitle: {
    color: '#fff', fontSize: 16, fontWeight: 700,
    padding: '16px 20px', borderBottom: '1px solid #3A3A3A',
  },
  exCell: {
    color: '#fff', fontSize: 15, fontWeight: 600,
    padding: '14px 20px', borderBottom: '1px solid #3A3A3A',
  },
  more: {
    color: '#888', fontSize: 13, padding: '10px 20px',
    cursor: 'pointer', textAlign: 'right',
  },
}
