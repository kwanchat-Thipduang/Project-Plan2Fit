// ============================================================
// LoginPage.jsx
// หน้า Login ของ Plan2Fit
// ซ้าย: โลโก้ขาวดำ | ขวา: ฟอร์ม login พื้นดำ
// ============================================================
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

export default function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm]     = useState({ username: '', password: '' })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)

  // อัปเดต state เมื่อพิมพ์
  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  // กด Sign in
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post('/auth/login', {
        email:    form.username,
        password: form.password,
      })
      // เก็บ JWT token ไว้ใน localStorage
      localStorage.setItem('token', res.data.token)
      navigate('/dashboard')
    } catch (err) {
      setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.wrapper}>
      {/* ── ซ้าย: โลโก้ ── */}
      <div style={styles.left}>
        <h1 style={styles.logo}>
          Plan<span style={styles.logoRed}>2fit</span>
        </h1>
      </div>

      {/* ── ขวา: ฟอร์ม ── */}
      <div style={styles.right}>
        <h2 style={styles.title}>Login</h2>

        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            style={styles.input}
            type="text"
            name="username"
            placeholder="Your Username"
            value={form.username}
            onChange={handleChange}
            required
          />
          <input
            style={styles.input}
            type="password"
            name="password"
            placeholder="Your Password"
            value={form.password}
            onChange={handleChange}
            required
          />

          <div style={{ textAlign: 'right', marginBottom: 20 }}>
            <span style={styles.forgot}>Forgot Password?</span>
          </div>

          {error && <p style={styles.error}>{error}</p>}

          <button style={styles.btnGreen} type="submit" disabled={loading}>
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'Sign in'}
          </button>
        </form>

        <div style={styles.divider}>
          <hr style={styles.line} />
          <span style={styles.orText}>or</span>
          <hr style={styles.line} />
        </div>

        <button style={styles.btnSocial}>
          Continue With &nbsp; <b>google</b> &nbsp; 🅖
        </button>
        <button style={{ ...styles.btnSocial, marginTop: 12 }}>
          Continue With &nbsp; <b>apple</b> &nbsp; 
        </button>

        <p style={styles.register}>
          Don't have an account?{' '}
          <span
            style={styles.link}
            onClick={() => navigate('/register')}
          >
            Sign up
          </span>
        </p>
      </div>
    </div>
  )
}

// ── Styles ──────────────────────────────────────────────────
const styles = {
  wrapper: {
    display: 'flex', height: '100vh', fontFamily: 'sans-serif',
  },
  left: {
    flex: 1, background: '#D9D9D9',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  logo: {
    fontSize: 48, fontWeight: 900, color: '#000', letterSpacing: -1,
  },
  logoRed: { color: '#E53935' },
  right: {
    flex: 1, background: '#1A1A1A',
    display: 'flex', flexDirection: 'column',
    justifyContent: 'center', padding: '0 60px',
  },
  title: {
    color: '#fff', fontSize: 36, fontWeight: 800, marginBottom: 32,
  },
  form: { display: 'flex', flexDirection: 'column' },
  input: {
    background: '#2C2C2C', border: '1px solid #3A3A3A', borderRadius: 12,
    padding: '16px 20px', color: '#fff', fontSize: 16, marginBottom: 16,
    outline: 'none',
  },
  forgot: { color: '#888', fontSize: 14, cursor: 'pointer' },
  error: { color: '#E53935', fontSize: 14, marginBottom: 12 },
  btnGreen: {
    background: '#4CAF50', color: '#000', fontWeight: 800,
    fontSize: 18, border: 'none', borderRadius: 30, padding: '16px',
    cursor: 'pointer', marginBottom: 24,
  },
  divider: {
    display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20,
  },
  line: { flex: 1, border: 'none', borderTop: '1px solid #3A3A3A' },
  orText: { color: '#888', fontSize: 14 },
  btnSocial: {
    background: '#F0F0F0', color: '#000', border: 'none',
    borderRadius: 30, padding: '14px', fontSize: 16,
    cursor: 'pointer', width: '100%',
  },
  register: { color: '#888', fontSize: 14, marginTop: 24, textAlign: 'center' },
  link: { color: '#4CAF50', cursor: 'pointer', fontWeight: 600 },
}
