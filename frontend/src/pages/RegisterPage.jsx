import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

const translations = {
  th: {
    languageLabel: 'ภาษา',
    title: 'สมัครสมาชิก',
    fields: {
      name: 'ชื่อ',
      email: 'Email',
      password: 'รหัสผ่าน',
      weight: 'น้ำหนัก (กก.)',
      height: 'ส่วนสูง (ซม.)',
      age: 'อายุ',
    },
    genderMale: 'ชาย',
    genderFemale: 'หญิง',
    submit: 'สมัครสมาชิก',
    defaultError: 'เกิดข้อผิดพลาด',
    haveAccount: 'มีบัญชีแล้ว?',
    login: 'เข้าสู่ระบบ',
  },
  en: {
    languageLabel: 'Language',
    title: 'Register',
    fields: {
      name: 'Name',
      email: 'Email',
      password: 'Password',
      weight: 'Weight (kg)',
      height: 'Height (cm)',
      age: 'Age',
    },
    genderMale: 'Male',
    genderFemale: 'Female',
    submit: 'Sign up',
    defaultError: 'Something went wrong',
    haveAccount: 'Already have an account?',
    login: 'Login',
  },
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    email: '', password: '', name: '',
    weight: '', height: '', age: '', gender: 'male'
  })
  const [error, setError] = useState('')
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

    try {
      await api.post('/auth/register', {
        ...form,
        weight: Number(form.weight),
        height: Number(form.height),
        age: Number(form.age),
        lang: language,
      })

      // Login อัตโนมัติหลังสมัครเสร็จ
      const loginRes = await api.post('/auth/login', {
        email: form.email,
        password: form.password,
        lang: language,
      })

      // เก็บ token แล้วไปหน้ากรอกข้อมูลร่างกาย
      localStorage.setItem('token', loginRes.data.token)
      navigate('/onboard')
    } catch (err) {
      setError(err.response?.data?.error || t.defaultError)
    }
  }

  const fields = [
    { name: 'name', type: 'text' },
    { name: 'email', type: 'email' },
    { name: 'password', type: 'password' },
    { name: 'weight', type: 'number' },
    { name: 'height', type: 'number' },
    { name: 'age', type: 'number' },
  ]

  return (
    <div style={styles.wrapper}>
      <div style={styles.left}>
        <h1 style={styles.logo}>
          Plan<span style={{ color: '#E53935' }}>2fit</span>
        </h1>
      </div>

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

          {fields.map((f) => (
            <input
              key={f.name}
              style={styles.input}
              type={f.type}
              name={f.name}
              placeholder={t.fields[f.name]}
              value={form[f.name]}
              onChange={handleChange}
              required
            />
          ))}

          <select
            name="gender"
            value={form.gender}
            onChange={handleChange}
            style={styles.input}
          >
            <option value="male">{t.genderMale}</option>
            <option value="female">{t.genderFemale}</option>
          </select>

          {error && <p style={{ color: '#E53935', fontSize: 14 }}>{error}</p>}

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
  wrapper: { display: 'flex', height: '100vh', fontFamily: 'sans-serif' },
  left: { flex: 1, background: '#D9D9D9', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logo: { fontSize: 48, fontWeight: 900, color: '#000' },
  right: { flex: 1, background: '#1A1A1A', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 60px', position: 'relative' },
  languageBox: { position: 'absolute', top: 24, right: 60, display: 'flex', alignItems: 'center', gap: 8 },
  languageLabel: { color: '#888', fontSize: 14, marginRight: 4 },
  langBtn: { background: '#2C2C2C', color: '#888', border: '1px solid #3A3A3A', borderRadius: 999, padding: '6px 12px', cursor: 'pointer', fontWeight: 700 },
  langBtnActive: { background: '#4CAF50', color: '#000', border: '1px solid #4CAF50', borderRadius: 999, padding: '6px 12px', cursor: 'pointer', fontWeight: 800 },
  title: { color: '#fff', fontSize: 28, fontWeight: 800, marginBottom: 24 },
  form: { display: 'flex', flexDirection: 'column', gap: 12 },
  input: { background: '#2C2C2C', border: '1px solid #3A3A3A', borderRadius: 12, padding: '14px 20px', color: '#fff', fontSize: 15, outline: 'none' },
  btnGreen: { background: '#4CAF50', color: '#000', fontWeight: 800, fontSize: 16, border: 'none', borderRadius: 30, padding: '14px', cursor: 'pointer', marginTop: 8 },
  link: { color: '#888', fontSize: 14, marginTop: 20, textAlign: 'center' },
}
