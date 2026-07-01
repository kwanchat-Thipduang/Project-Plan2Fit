import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    email: '', password: '', name: '',
    weight: '', height: '', age: '', gender: 'male'
  })
  const [error, setError] = useState('')

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    // ใหม่ — สมัครแล้ว login อัตโนมัติ แล้วไป /onboard เลย
try {
  await api.post('/auth/register', {
    ...form,
    weight: Number(form.weight),
    height: Number(form.height),
    age:    Number(form.age),
  })

  // Login อัตโนมัติหลังสมัครเสร็จ
  const loginRes = await api.post('/auth/login', {
    email:    form.email,
    password: form.password,
  })

  // เก็บ token แล้วไปหน้ากรอกข้อมูลร่างกาย
  localStorage.setItem('token', loginRes.data.token)
  navigate('/onboard')

} catch (err) {
  setError(err.response?.data?.error || 'เกิดข้อผิดพลาด')
}
  }

  return (
    <div style={styles.wrapper}>
      <div style={styles.left}>
        <h1 style={styles.logo}>
          Plan<span style={{ color: '#E53935' }}>2fit</span>
        </h1>
      </div>

      <div style={styles.right}>
        <h2 style={styles.title}>สมัครสมาชิก</h2>
        <form onSubmit={handleSubmit} style={styles.form}>

          {[
            { name: 'name',     placeholder: 'ชื่อ',          type: 'text'   },
            { name: 'email',    placeholder: 'Email',          type: 'email'  },
            { name: 'password', placeholder: 'รหัสผ่าน',      type: 'password'},
            { name: 'weight',   placeholder: 'น้ำหนัก (กก.)', type: 'number' },
            { name: 'height',   placeholder: 'ส่วนสูง (ซม.)', type: 'number' },
            { name: 'age',      placeholder: 'อายุ',           type: 'number' },
          ].map((f) => (
            <input
              key={f.name}
              style={styles.input}
              type={f.type}
              name={f.name}
              placeholder={f.placeholder}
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
            <option value="male">ชาย</option>
            <option value="female">หญิง</option>
          </select>

          {error && <p style={{ color: '#E53935', fontSize: 14 }}>{error}</p>}

          <button style={styles.btnGreen} type="submit">
            สมัครสมาชิก
          </button>
        </form>

        <p style={styles.link}>
          มีบัญชีแล้ว?{' '}
          <span
            style={{ color: '#4CAF50', cursor: 'pointer' }}
            onClick={() => navigate('/login')}
          >
            Login
          </span>
        </p>
      </div>
    </div>
  )
}

const styles = {
  wrapper:  { display: 'flex', height: '100vh', fontFamily: 'sans-serif' },
  left:     { flex: 1, background: '#D9D9D9', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  logo:     { fontSize: 48, fontWeight: 900, color: '#000' },
  right:    { flex: 1, background: '#1A1A1A', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 60px' },
  title:    { color: '#fff', fontSize: 28, fontWeight: 800, marginBottom: 24 },
  form:     { display: 'flex', flexDirection: 'column', gap: 12 },
  input:    { background: '#2C2C2C', border: '1px solid #3A3A3A', borderRadius: 12, padding: '14px 20px', color: '#fff', fontSize: 15, outline: 'none' },
  btnGreen: { background: '#4CAF50', color: '#000', fontWeight: 800, fontSize: 16, border: 'none', borderRadius: 30, padding: '14px', cursor: 'pointer', marginTop: 8 },
  link:     { color: '#888', fontSize: 14, marginTop: 20, textAlign: 'center' },
}