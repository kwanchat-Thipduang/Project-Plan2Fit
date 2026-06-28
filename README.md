# ============================================================
#  Plan2Fit — README
#  อ่านก่อนเริ่ม! ขั้นตอนติดตั้งและรันโปรเจกต์
# ============================================================

## โครงสร้างโปรเจกต์

plan2fit/
├── frontend/               ← React + Vite + Tailwind
│   └── src/
│       ├── pages/
│       │   ├── LoginPage.jsx          ← หน้า Login
│       │   ├── DashboardPage.jsx      ← หน้าภาพรวม
│       │   ├── SchedulePage.jsx       ← หน้าตารางออกกำลังกาย
│       │   └── ScheduleEditorPage.jsx ← หน้าแก้ไขตาราง
│       ├── components/
│       │   └── Sidebar.jsx            ← เมนูซ้าย (ใช้ร่วมทุกหน้า)
│       ├── services/
│       │   └── api.js                 ← Axios ส่วนกลาง + JWT
│       └── App.jsx                    ← Routing ทั้งหมด
│
└── backend/                ← Node.js + Express
    ├── routes/
    │   ├── auth.js         ← /api/auth/login, /register
    │   ├── dashboard.js    ← /api/dashboard/metrics, /today
    │   └── schedule.js     ← /api/schedule (CRUD)
    ├── middleware/
    │   └── authMiddleware.js ← ตรวจ JWT token
    ├── prisma/
    │   └── schema.prisma   ← โครงสร้าง Database ทั้งหมด
    ├── .env                ← DATABASE_URL + JWT_SECRET
    └── index.js            ← Server หลัก

## ขั้นตอนติดตั้ง

### 1) ติดตั้ง Frontend

cd frontend
npm create vite@latest . -- --template react
npm install
npm install react-router-dom axios

แล้ววางไฟล์จากโฟลเดอร์นี้ลงไป

### 2) ติดตั้ง Backend

cd backend
npm init -y
npm install express cors dotenv bcrypt jsonwebtoken
npm install prisma @prisma/client
npm install -D nodemon

เพิ่มใน package.json:
"scripts": {
  "dev": "nodemon index.js",
  "start": "node index.js"
}

### 3) ตั้งค่า .env (สร้างไฟล์ .env ใน backend/)

DATABASE_URL="postgresql://postgres:รหัสผ่าน@localhost:5432/plan2fit"
JWT_SECRET="plan2fit_super_secret_2025"
PORT=5000

### 4) สร้าง Database

ติดตั้ง pgAdmin 4 จาก https://www.pgadmin.org/download/
สร้าง Database ชื่อ "plan2fit" ใน pgAdmin

แล้วรัน:
cd backend
npx prisma migrate dev --name init

คำสั่งนี้จะสร้าง table ทั้งหมดใน PostgreSQL อัตโนมัติ

### 5) รัน Backend

cd backend
npm run dev
→ Server รันที่ http://localhost:5000

### 6) รัน Frontend (เปิด Terminal ใหม่)

cd frontend
npm run dev
→ เปิด http://localhost:5173

## API Endpoints

| Method | URL                              | หน้าที่                     |
|--------|----------------------------------|-----------------------------|
| POST   | /api/auth/register               | สมัครสมาชิก                 |
| POST   | /api/auth/login                  | Login รับ JWT token          |
| GET    | /api/dashboard/metrics           | BMI, วันที่ออก, Volume      |
| GET    | /api/dashboard/today             | ท่าออกกำลังกายวันนี้        |
| GET    | /api/schedule                    | ตารางทั้งหมด                |
| GET    | /api/schedule/days               | รายการวัน (Editor)          |
| GET    | /api/schedule/:id/exercises      | ท่าของวันที่เลือก           |
| PATCH  | /api/schedule/exercise/:id       | แก้ sets/reps/weight        |
| POST   | /api/schedule/exercise           | เพิ่มท่าใหม่                |
| DELETE | /api/schedule/exercise/:id       | ลบท่า                       |
