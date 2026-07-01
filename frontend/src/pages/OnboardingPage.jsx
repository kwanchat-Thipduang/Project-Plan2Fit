// ============================================================
// OnboardingPage.jsx
// หน้ากรอกข้อมูลร่างกาย — แสดงหลังสมัครสมาชิกครั้งแรก
// ถ้ากรอกไว้แล้ว (มี onboarded = true) → ไป Dashboard เลย
// ============================================================
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

export default function OnboardingPage() {
  const navigate = useNavigate()

  // ── ตรวจสอบว่าเคยกรอกแล้วหรือยัง ──────────────────────────
  useEffect(() => {
    const checkOnboarded = async () => {
      try {
        const res = await api.get('/user/profile')
        // ถ้ามีข้อมูลครบแล้ว → ไป dashboard เลย
        if (res.data.onboarded) {
          navigate('/dashboard', { replace: true })
        }
      } catch {
        // ถ้า error (เช่น token หมด) ปล่อยให้อยู่หน้านี้ต่อ
      }
    }
    checkOnboarded()
  }, [navigate])

  // ── State ────────────────────────────────────────────────────
  const [weight,     setWeight]     = useState(75)
  const [height,     setHeight]     = useState(173)
  const [age,        setAge]        = useState(25)
  const [gender,     setGender]     = useState('male')
  const [goal,       setGoal]       = useState('')
  const [experience, setExperience] = useState('')
  const [days,       setDays]       = useState(null)
  const [loading,    setLoading]    = useState(false)
  const [error,      setError]      = useState('')

  // ── ตัวเลือก ─────────────────────────────────────────────────
  const goals = [
    { value: 'hypertrophy', label: 'เพิ่มกล้ามเนื้อ' },
    { value: 'fat_loss',    label: 'ลดไขมัน'         },
    { value: 'strength',    label: 'เพิ่มความแข็งแรง' },
    { value: 'weight_loss', label: 'ลดน้ำหนัก'        },
    { value: 'health',      label: 'รักษาความฟิต'     },
  ]

  const experiences = [
    { value: 'beginner',     label: 'มือใหม่'    },
    { value: 'intermediate', label: 'ระดับกลาง'  },
    { value: 'advanced',     label: 'ขั้นสูง'    },
  ]

  const dayOptions = [2, 3, 4, 5, 6]

  // ── Submit ────────────────────────────────────────────────────
  const handleSubmit = async () => {
    // Validate
    if (!goal)       return setError('กรุณาเลือกเป้าหมาย')
    if (!experience) return setError('กรุณาเลือกความชำนาญ')
    if (!days)       return setError('กรุณาเลือกจำนวนวัน')
    setError('')
    setLoading(true)

    try {
      // บันทึกข้อมูลและให้ algorithm สร้างตาราง
      await api.post('/onboard', {
        weight,
        height,
        age,
        gender,
        goal,
        experience,
        daysPerWeek:    days,
        activityLevel:  'moderate',
        equipment:      ['barbell', 'dumbbell', 'cable', 'machine'],
        sessionMinutes: 60,
      })
      // ไป dashboard หลัง onboard เสร็จ
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.response?.data?.error || 'เกิดข้อผิดพลาด กรุณาลองใหม่')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      {/* ── Header ── */}
      <header style={styles.header}>
        <h1 style={styles.logo}>
          Plan<span style={styles.logoRed}>2fit</span>
        </h1>
      </header>

      <div style={styles.content}>
        <h2 style={styles.pageTitle}>ข้อมูลร่างกาย</h2>
        <p style={styles.pageSub}>ระบบจะใช้ข้อมูลนี้คำนวณโปรแกรมที่เหมาะสม</p>

        {/* ── Row 1: น้ำหนัก + ส่วนสูง ── */}
        <div style={styles.row2}>
          <SliderCard
            label="น้ำหนัก"
            unit="กก."
            unitLabel="(กิโลกรัม)"
            min={35} max={150}
            value={weight}
            onChange={setWeight}
          />
          <SliderCard
            label="ส่วนสูง"
            unit="ซม."
            unitLabel="(เซนติเมตร)"
            min={140} max={220}
            value={height}
            onChange={setHeight}
          />
        </div>

        {/* ── Row 1b: อายุ + เพศ ── */}
        <div style={styles.row2}>
          <SliderCard
            label="อายุ"
            unit="ปี"
            unitLabel="(ปี)"
            min={10} max={80}
            value={age}
            onChange={setAge}
          />
          <div style={styles.card}>
            <p style={styles.cardLabel}>
              เพศ
            </p>
            <div style={styles.pillRow}>
              {[
                { value: 'male',   label: 'ชาย'  },
                { value: 'female', label: 'หญิง' },
              ].map((g) => (
                <PillBtn
                  key={g.value}
                  label={g.label}
                  selected={gender === g.value}
                  onSelect={() => setGender(g.value)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ── เป้าหมาย ── */}
        <div style={styles.card}>
          <p style={styles.cardLabel}>เป้าหมาย</p>
          <div style={styles.pillRow}>
            {goals.map((g) => (
              <PillBtn
                key={g.value}
                label={g.label}
                selected={goal === g.value}
                onSelect={() => setGoal(g.value)}
              />
            ))}
          </div>
        </div>

        {/* ── Row 3: ความชำนาญ + จำนวนวัน ── */}
        <div style={styles.row2}>
          <div style={styles.card}>
            <p style={styles.cardLabel}>ความชำนาญ</p>
            <div style={styles.pillRow}>
              {experiences.map((e) => (
                <PillBtn
                  key={e.value}
                  label={e.label}
                  selected={experience === e.value}
                  onSelect={() => setExperience(e.value)}
                />
              ))}
            </div>
          </div>

          <div style={styles.card}>
            <p style={styles.cardLabel}>จำนวนวันออกกำลังกายต่อสัปดาห์</p>
            <div style={styles.pillRow}>
              {dayOptions.map((d) => (
                <PillBtn
                  key={d}
                  label={`${d} วัน`}
                  selected={days === d}
                  onSelect={() => setDays(d)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ── Error ── */}
        {error && <p style={styles.error}>{error}</p>}

        {/* ── Submit ── */}
        <button
          style={{ ...styles.btnSubmit, opacity: loading ? 0.7 : 1 }}
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? 'กำลังสร้างโปรแกรม...' : 'ถัดไป - ดูโปรแกรมที่แนะนำ'}
        </button>
      </div>
    </div>
  )
}

// ── Slider Card Component ────────────────────────────────────
function SliderCard({ label, unit, unitLabel, min, max, value, onChange }) {
  return (
    <div style={styles.card}>
      <p style={styles.cardLabel}>
        {label} <span style={styles.cardUnit}>{unitLabel}</span>
      </p>
      <input
        type="range"
        min={min} max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={styles.slider}
      />
      <div style={styles.sliderMinMax}>
        <span>{min}</span>
        <span style={styles.sliderValue}>{value} {unit}</span>
        <span>{max}</span>
      </div>
    </div>
  )
}

// ── Pill Button Component ────────────────────────────────────
function PillBtn({ label, selected, onSelect }) {
  return (
    <button
      onClick={onSelect}
      style={{
        ...styles.pill,
        ...(selected ? styles.pillSelected : {}),
      }}
    >
      {label}
    </button>
  )
}

// ── Styles ───────────────────────────────────────────────────
const styles = {
  page: {
    minHeight: '100vh',
    background: '#111',
    color: '#fff',
    fontFamily: 'sans-serif',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 32px',
    borderBottom: '1px solid #2A2A2A',
  },
  logo: {
    fontSize: 22, fontWeight: 900, color: '#fff', margin: 0,
  },
  logoRed: { color: '#E53935' },

  content: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: '32px 32px 60px',
  },
  pageTitle: {
    fontSize: 28, fontWeight: 800, color: '#fff', margin: '0 0 6px',
  },
  pageSub: {
    fontSize: 14, color: '#888', margin: '0 0 28px',
  },

  // Layout
  row2: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 20,
    marginBottom: 20,
  },

  // Card
  card: {
    background: '#1E1E1E',
    borderRadius: 16,
    padding: '24px 28px',
    marginBottom: 0,
  },
  cardLabel: {
    fontSize: 16, fontWeight: 700, color: '#fff',
    margin: '0 0 16px',
  },
  cardUnit: {
    fontSize: 13, fontWeight: 400, color: '#888', marginLeft: 6,
  },

  // Slider
  slider: {
    width: '100%',
    accentColor: '#fff',
    cursor: 'pointer',
    marginBottom: 8,
  },
  sliderMinMax: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: 13,
    color: '#888',
  },
  sliderValue: {
    fontSize: 22, fontWeight: 800, color: '#fff',
  },

  // Pill
  pillRow: {
    display: 'flex', flexWrap: 'wrap', gap: 10,
  },
  pill: {
    background: 'transparent',
    color: '#fff',
    border: '1.5px solid #fff',
    borderRadius: 24,
    padding: '8px 20px',
    fontSize: 15,
    cursor: 'pointer',
    fontFamily: 'sans-serif',
    transition: 'all 0.15s',
  },
  pillSelected: {
    background: '#fff',
    color: '#111',
    fontWeight: 700,
  },

  // Submit
  btnSubmit: {
    width: '100%',
    background: '#4CAF50',
    color: '#000',
    fontWeight: 800,
    fontSize: 18,
    border: 'none',
    borderRadius: 12,
    padding: '18px',
    cursor: 'pointer',
    marginTop: 12,
    fontFamily: 'sans-serif',
  },

  error: {
    color: '#E53935', fontSize: 14,
    marginTop: 8, textAlign: 'center',
  },
}
