import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

const translations = {
  th: {
    languageLabel: 'ภาษา',
    title: 'สมัครสมาชิก',
    fields: {
      name:            'ชื่อ',
      email:           'Email',
      password:        'รหัสผ่าน',
      confirmPassword: 'ยืนยันรหัสผ่าน',
    },
    submit:           'สมัครสมาชิก',
    defaultError:     'เกิดข้อผิดพลาด',
    passwordMismatch: 'รหัสผ่านไม่ตรงกัน กรุณาลองใหม่',
    haveAccount:      'มีบัญชีแล้ว?',
    login:            'เข้าสู่ระบบ',
  },
  en: {
    languageLabel: 'Language',
    title: 'Register',
    fields: {
      name:            'Name',
      email:           'Email',
      password:        'Password',
      confirmPassword: 'Confirm Password',
    },
    submit:           'Sign up',
    defaultError:     'Something went wrong',
    passwordMismatch: 'Passwords do not match',
    haveAccount:      'Already have an account?',
    login:            'Login',
  },
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: ''
  })
  const [error,    setError]    = useState('')
  const [language, setLanguage] = useState(
    () => localStorage.getItem('language') || 'th'
  )

  const t = translations[language]

  const handleLanguageChange = (lang) => {
    setLanguage(lang)
    localStorage.setItem('language', lang)
    setError('')
  }

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // ตรวจ password ต้องตรงกัน
    if (form.password !== form.confirmPassword) {
      return setError(t.passwordMismatch)
    }

    try {
      // สมัครสมาชิก (ส่งแค่ name, email, password)
      await api.post('/auth/register', {
        name:     form.name,
        email:    form.email,
        password: form.password,
      })

      // Login อัตโนมัติหลังสมัครเสร็จ
      const loginRes = await api.post('/auth/login', {
        email:    form.email,
        password: form.password,
      })

      // เก็บ token → ไปกรอกข้อมูลร่างกายที่หน้า Onboard
      localStorage.setItem('token', loginRes.data.token)
      navigate('/onboard')

    } catch (err) {
      setError(err.response?.data?.error || t.defaultError)
    }
  }

  const fields = [
    { name: 'name',            type: 'text'     },
    { name: 'email',           type: 'email'    },
    { name: 'password',        type: 'password' },
    { name: 'confirmPassword', type: 'password' },
  ]

  return (
    <div style={styles.wrapper}>
      <div style={styles.left}>
        <h1 style={styles.logo}>
          Plan<span style={{ color: '#E53935' }}>2fit</span>
        </h1>
      </div>

      <div style={styles.right}>
        {/* ── Language Toggle ── */}
        <div style={styles.languageBox}>
          <span style={styles.languageLabel}>{t.languageLabel}</span>
          {['th', 'en'].map((lang) => (
            <button
              key={lang}
              type="button"
              style={language === lang ? styles.langBtnActive : styles.langBtn}
              onClick={() => handleLanguageChange(lang)}
            >
              {lang === 'th' ? 'ไทย' : 'EN'}
            </button>
          ))}
        </div>

        <h2 style={styles.title}>{t.title}</h2>

        <form onSubmit={handleSubmit} style={styles.form}>
          {fields.map((f) => (
            <div key={f.name}>
              <input
                style={{
                  ...styles.input,
                  // ถ้า confirmPassword ไม่ตรง ขีดเส้นแดง
                  ...(f.name === 'confirmPassword' &&
                    form.confirmPassword &&
                    form.password !== form.confirmPassword
                      ? { borderColor: '#E53935' }
                      : {}),
                  // ถ้าตรงแล้ว ขีดเส้นเขียว
                  ...(f.name === 'confirmPassword' &&
                    form.confirmPassword &&
                    form.password === form.confirmPassword
                      ? { borderColor: '#4CAF50' }
                      : {}),
                }}
                type={f.type}
                name={f.name}
                placeholder={t.fields[f.name]}
                value={form[f.name]}
                onChange={handleChange}
                required
              />
              {/* hint ใต้ช่อง confirmPassword */}
              {f.name === 'confirmPassword' && form.confirmPassword && (
                <p style={{
                  fontSize: 12, marginTop: 4,
                  color: form.password === form.confirmPassword
                    ? '#4CAF50' : '#E53935'
                }}>
                  {form.password === form.confirmPassword
                    ? '✓ รหัสผ่านตรงกัน'
                    : '✗ รหัสผ่านไม่ตรงกัน'}
                </p>
              )}
            </div>
          ))}

          {error && <p style={styles.error}>{error}</p>}

          <button style={styles.btnGreen} type="submit">
            {t.submit}
          </button>
        </form>

        <p style={styles.link}>
          {t.haveAccount}{' '}
          <span
            style={{ color: '#4CAF50', cursor: 'pointer' }}
            onClick={() => navigate('/login')}
          >
            {t.login}
          </span>
        </p>
      </div>
    </div>
  )
}

const styles = {
  wrapper:       { display: 'flex', height: '100vh', fontFamily: 'sans-serif' },
  left:          { flex: 1, background: '#D9D9D9', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logo:          { fontSize: 48, fontWeight: 900, color: '#000' },
  right:         { flex: 1, background: '#1A1A1A', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 60px', position: 'relative' },
  languageBox:   { position: 'absolute', top: 24, right: 60, display: 'flex', alignItems: 'center', gap: 8 },
  languageLabel: { color: '#888', fontSize: 14 },
  langBtn:       { background: '#2C2C2C', color: '#888', border: '1px solid #3A3A3A', borderRadius: 999, padding: '6px 12px', cursor: 'pointer', fontWeight: 700 },
  langBtnActive: { background: '#4CAF50', color: '#000', border: '1px solid #4CAF50', borderRadius: 999, padding: '6px 12px', cursor: 'pointer', fontWeight: 800 },
  title:         { color: '#fff', fontSize: 28, fontWeight: 800, marginBottom: 24 },
  form:          { display: 'flex', flexDirection: 'column', gap: 12 },
  input:         { background: '#2C2C2C', border: '1px solid #3A3A3A', borderRadius: 12, padding: '14px 20px', color: '#fff', fontSize: 15, outline: 'none', width: '100%' },
  btnGreen:      { background: '#4CAF50', color: '#000', fontWeight: 800, fontSize: 16, border: 'none', borderRadius: 30, padding: '14px', cursor: 'pointer', marginTop: 8 },
  link:          { color: '#888', fontSize: 14, marginTop: 20, textAlign: 'center' },
  error:         { color: '#E53935', fontSize: 14 },
}