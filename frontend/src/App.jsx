// ============================================================
// App.jsx
// จุดเริ่มต้นของ React — กำหนด route ทุกหน้า
// ============================================================
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LoginPage           from './pages/LoginPage'
import DashboardPage       from './pages/DashboardPage'
import SchedulePage        from './pages/SchedulePage'
import ScheduleEditorPage  from './pages/ScheduleEditorPage'
import RegisterPage from './pages/RegisterPage'
import OnboardingPage from './pages/OnboardingPage'

// ป้องกันหน้าที่ต้อง login ก่อน
function PrivateRoute({ children }) {
  const token = localStorage.getItem('token')
  return token ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />

        <Route path="/register" element={<RegisterPage />} />

        {/* Private — ต้อง login ก่อน */}
        <Route path="/dashboard" element={
          <PrivateRoute><DashboardPage /></PrivateRoute>
        }/>
        <Route path="/schedule" element={
          <PrivateRoute><SchedulePage /></PrivateRoute>
        }/>
        <Route path="/schedule/edit" element={
          <PrivateRoute><ScheduleEditorPage /></PrivateRoute>
        }/>
        <Route path="/onboard" element={
          <PrivateRoute><OnboardingPage /></PrivateRoute>
        }/>

        {/* Default → login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
