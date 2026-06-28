// ============================================================
// Sidebar.jsx
// Sidebar ซ้าย — ใช้ร่วมกันทุกหน้า
// props: active — ชื่อเมนูที่กำลังเปิดอยู่
// ============================================================
import { useNavigate } from 'react-router-dom'

const MENU = [
  { label: 'ภาพรวม',            path: '/dashboard' },
  { label: 'ตารางออกกำลังกาย',  path: '/schedule'  },
  { label: 'ความก้าวหน้า',      path: '/progress'  },
  { label: 'ท่าออกกำลังกาย',   path: '/exercises' },
]

export default function Sidebar({ active }) {
  const navigate = useNavigate()

  return (
    <aside style={styles.sidebar}>
      {/* โลโก้ */}
      <div style={styles.logoWrap}>
        <h1 style={styles.logo}>
          Plan<span style={styles.logoRed}>2fit</span>
        </h1>
      </div>

      {/* เมนู */}
      <nav>
        {MENU.map((item) => (
          <div
            key={item.label}
            style={
              active === item.label ? styles.menuActive : styles.menuItem
            }
            onClick={() => navigate(item.path)}
          >
            {item.label}
          </div>
        ))}
      </nav>
    </aside>
  )
}

const styles = {
  sidebar: {
    width: 220, background: '#1A1A1A', minHeight: '100vh',
    display: 'flex', flexDirection: 'column', flexShrink: 0,
  },
  logoWrap: {
    padding: '20px 24px 16px', borderBottom: '1px solid #2A2A2A',
  },
  logo: { fontSize: 22, fontWeight: 900, color: '#fff', margin: 0 },
  logoRed: { color: '#E53935' },
  menuItem: {
    padding: '18px 24px', fontSize: 16, fontWeight: 600,
    color: '#888', cursor: 'pointer',
    borderLeft: '4px solid transparent',
  },
  menuActive: {
    padding: '18px 24px', fontSize: 16, fontWeight: 700,
    color: '#fff', cursor: 'pointer',
    background: '#2A2A2A', borderLeft: '4px solid #4CAF50',
  },
}
