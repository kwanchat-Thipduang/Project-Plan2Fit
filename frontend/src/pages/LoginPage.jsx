// ============================================================
// LoginPage.jsx
// หน้า Login ของ Plan2Fit
// ซ้าย: โลโก้ขาวดำ | ขวา: ฟอร์ม login พื้นดำ
// รองรับการสลับภาษา ไทย / อังกฤษ
// ============================================================
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

const translations = {
  th: {
    languageLabel: 'ภาษา',
    title: 'เข้าสู่ระบบ',
    usernamePlaceholder: 'อีเมลหรือชื่อผู้ใช้',
    passwordPlaceholder: 'รหัสผ่าน',
    forgotPassword: 'ลืมรหัสผ่าน?',
    loading: 'กำลังเข้าสู่ระบบ...',
    signIn: 'เข้าสู่ระบบ',
    or: 'หรือ',
    continueWithGoogle: 'ดำเนินการต่อด้วย',
    continueWithApple: 'ดำเนินการต่อด้วย',
    noAccount: 'ยังไม่มีบัญชี?',
    signUp: 'สมัครสมาชิก',
    loginError: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
  },
  en: {
    languageLabel: 'Language',
    title: 'Login',
    usernamePlaceholder: 'Your Email or Username',
    passwordPlaceholder: 'Your Password',
    forgotPassword: 'Forgot Password?',
    loading: 'Signing in...',
    signIn: 'Sign in',
    or: 'or',
    continueWithGoogle: 'Continue With',
    continueWithApple: 'Continue With',
    noAccount: "Don't have an account?",
    signUp: 'Sign up',
    loginError: 'Invalid username or password',
  },
}

export default function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [language, setLanguage] = useState(
    () => localStorage.getItem('language') || 'th'
  )

  const t = translations[language]

  const handleLanguageChange = (lang) => {
    setLanguage(lang)
    localStorage.setItem('language', lang)
    setError('')
  }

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
        email: form.username,
        password: form.password,
        lang: language,
      })
      // เก็บ JWT token ไว้ใน localStorage
      localStorage.setItem('token', res.data.token)
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.error || t.loginError)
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
        <div style={styles.languageBox}>
          <span style={styles.languageLabel}>{t.languageLabel}</span>
          <button
            type="button"
            style={language === 'th' ? styles.langBtnActive : styles.langBtn}
            onClick={() => handleLanguageChange('th')}
          >
            ไทย
          </button>
          <button
            type="button"
            style={language === 'en' ? styles.langBtnActive : styles.langBtn}
            onClick={() => handleLanguageChange('en')}
          >
            EN
          </button>
        </div>

        <h2 style={styles.title}>{t.title}</h2>

        <form onSubmit={handleSubmit} style={styles.form}>
          <input
            style={styles.input}
            type="text"
            name="username"
            placeholder={t.usernamePlaceholder}
            value={form.username}
            onChange={handleChange}
            required
          />
          <input
            style={styles.input}
            type="password"
            name="password"
            placeholder={t.passwordPlaceholder}
            value={form.password}
            onChange={handleChange}
            required
          />

          <div style={{ textAlign: 'right', marginBottom: 20 }}>
            <span style={styles.forgot}>{t.forgotPassword}</span>
          </div>

          {error && <p style={styles.error}>{error}</p>}

          <button style={styles.btnGreen} type="submit" disabled={loading}>
            {loading ? t.loading : t.signIn}
          </button>
        </form>

        <div style={styles.divider}>
          <hr style={styles.line} />
          <span style={styles.orText}>{t.or}</span>
          <hr style={styles.line} />
        </div>

        <button style={styles.btnSocial}>
          {t.continueWithGoogle} &nbsp; <b>google</b> &nbsp; 🅖
        </button>
        <button style={{ ...styles.btnSocial, marginTop: 12 }}>
          {t.continueWithApple} &nbsp; <b>apple</b> &nbsp;
        </button>

        <p style={styles.register}>
          {t.noAccount}{' '}
          <span
            style={styles.link}
            onClick={() => navigate('/register')}
          >
            {t.signUp}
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
    justifyContent: 'center', padding: '0 60px', position: 'relative',
  },
  languageBox: {
    position: 'absolute', top: 24, right: 60,
    display: 'flex', alignItems: 'center', gap: 8,
  },
  languageLabel: { color: '#888', fontSize: 14, marginRight: 4 },
  langBtn: {
    background: '#2C2C2C', color: '#888', border: '1px solid #3A3A3A',
    borderRadius: 999, padding: '6px 12px', cursor: 'pointer', fontWeight: 700,
  },
  langBtnActive: {
    background: '#4CAF50', color: '#000', border: '1px solid #4CAF50',
    borderRadius: 999, padding: '6px 12px', cursor: 'pointer', fontWeight: 800,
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
