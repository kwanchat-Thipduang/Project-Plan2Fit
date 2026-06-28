// ============================================================
// services/api.js
// ตั้งค่า Axios ส่วนกลาง — URL และ JWT token อัตโนมัติ
// ============================================================
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:5000/api', // เปลี่ยนเป็น URL จริงตอน deploy
})

// แนบ JWT token ทุก request อัตโนมัติ
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ถ้า token หมดอายุ (401) → ไป login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
