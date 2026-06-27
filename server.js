const express = require('express');
const path = require('path');
const app = express();
const port = 3000;

// ให้ Express ให้บริการไฟล์ Static (เช่น HTML, CSS)
app.use(express.static(__dirname));

// Middleware สำหรับอ่านข้อมูลจาก Form (POST)
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// ข้อมูล User สำหรับทดสอบ
const TEST_USER = {
    username: "test1",
    password: "1234"
};

// Route สำหรับหน้า Login (เมื่อพิมพ์ http://localhost:3000/login.html)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'html', 'login.html'));
});

// Route สำหรับตรวจสอบการ Login
app.post('/login', (req, res) => {
    const { email, password } = req.body;

    console.log("พยายามเข้าสู่ระบบด้วย:", email, password);

    // ตรวจสอบค่าที่ส่งมา
if (email === TEST_USER.username && password === TEST_USER.password) {
    res.redirect('/html/dashboard.html');
} else {
    res.redirect('/html/login.html?error=1');
}
});

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});
app.post("/signup", (req, res) => {

    const { fullname, email, username, password } = req.body;

    // TODO
    // ตรวจสอบว่ามี Username ซ้ำหรือไม่

    // TODO
    // บันทึกลง Database

    res.json({
        success: true
    });

});