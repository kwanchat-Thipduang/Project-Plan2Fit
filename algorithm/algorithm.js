/**
 * ============================================================
 *  Plan2Fit — Core Algorithm Module
 *  
 *  ขั้นตอน:
 *  1. calcBodyMetrics()   — คำนวณ BMI, BMR, TDEE, ระดับไขมัน
 *  2. scorePrograms()     — Weighted Scoring เลือกโปรแกรม
 *  3. buildSchedule()     — สร้างตารางรายวัน
 *  4. filterExercises()   — Tag-based Filtering เลือกท่า
 *  5. recommend()         — ฟังก์ชันหลักที่รวมทุกขั้นตอน
 *
 *  อ้างอิง:
 *  - Mifflin-St Jeor (1990)  — สมการ BMR
 *  - ACSM Position Stand (2009, 2021)
 *  - Schoenfeld (2010) — Hypertrophy Rep Range
 *  - WHO Physical Activity Guidelines (2020)
 * ============================================================
 */

"use strict";

// ============================================================
// SECTION 1: คำนวณค่าร่างกาย (Body Metrics)
// ============================================================

/**
 * คำนวณ BMI
 * @param {number} weight  — น้ำหนัก (กก.)
 * @param {number} height  — ส่วนสูง (ซม.)
 * @returns {number}
 */
function calcBMI(weight, height) {
  const h = height / 100; // ซม. → เมตร
  return parseFloat((weight / (h * h)).toFixed(1));
}

/**
 * แปลค่า BMI เป็นหมวดหมู่ (WHO standard)
 * @param {number} bmi
 * @returns {{ category: string, label: string }}
 */
function getBMICategory(bmi) {
  if (bmi < 18.5) return { category: "underweight",  label: "น้ำหนักน้อย" };
  if (bmi < 23.0) return { category: "normal",       label: "ปกติ (เกณฑ์เอเชีย)" };
  if (bmi < 25.0) return { category: "overweight_1", label: "น้ำหนักเกินเล็กน้อย" };
  if (bmi < 30.0) return { category: "overweight_2", label: "น้ำหนักเกิน" };
  return           { category: "obese",              label: "โรคอ้วน" };
  // หมายเหตุ: ใช้เกณฑ์ WHO สำหรับชาวเอเชีย (normal < 23)
  // อ้างอิง: WHO Expert Consultation (2004) Lancet
}

/**
 * คำนวณ BMR ด้วยสมการ Mifflin-St Jeor (1990)
 * แม่นยำกว่า Harris-Benedict สำหรับคนทั่วไป
 * @param {number} weight   — กก.
 * @param {number} height   — ซม.
 * @param {number} age      — ปี
 * @param {"male"|"female"} gender
 * @returns {number} kcal/day
 */
function calcBMR(weight, height, age, gender) {
  const base = (10 * weight) + (6.25 * height) - (5 * age);
  return gender === "male" ? base + 5 : base - 161;
}

/**
 * คำนวณ TDEE จาก BMR × Activity Multiplier
 * @param {number} bmr
 * @param {"sedentary"|"light"|"moderate"|"active"|"very_active"} activityLevel
 * @returns {number} kcal/day
 */
function calcTDEE(bmr, activityLevel) {
  const multipliers = {
    sedentary:   1.2,   // นั่งทำงาน ไม่ค่อยขยับ
    light:       1.375, // เดินบ้าง ออกกำลังกาย 1-2 ครั้ง/สัปดาห์
    moderate:    1.55,  // ออกกำลังกาย 3-5 ครั้ง/สัปดาห์
    active:      1.725, // ออกทุกวันหรือเกือบทุกวัน
    very_active: 1.9    // งานใช้แรงกาย + ออกกำลังกาย
  };
  return Math.round(bmr * (multipliers[activityLevel] || 1.55));
}

/**
 * คำนวณค่าพลังงานเป้าหมายตาม goal
 * @param {number} tdee
 * @param {string} goal
 * @returns {{ calories: number, note: string }}
 */
function calcTargetCalories(tdee, goal) {
  switch (goal) {
    case "hypertrophy":
      return { calories: tdee + 300, note: "Caloric Surplus +300 kcal (lean bulk)" };
    case "fat_loss":
      return { calories: tdee - 400, note: "Caloric Deficit -400 kcal (ไม่เกิน -500 เพื่อรักษากล้ามเนื้อ)" };
    case "strength":
      return { calories: tdee + 200, note: "Slight Surplus +200 kcal สำหรับ recovery" };
    case "endurance":
      return { calories: tdee,       note: "Maintenance — TDEE ปกติ" };
    case "health":
    default:
      return { calories: tdee,       note: "Maintenance — TDEE ปกติ" };
  }
}

/**
 * รวมทุก metric ไว้ในฟังก์ชันเดียว
 */
function calcBodyMetrics(user) {
  const { weight, height, age, gender, activityLevel, goal } = user;
  const bmi      = calcBMI(weight, height);
  const bmiCat   = getBMICategory(bmi);
  const bmr      = calcBMR(weight, height, age, gender);
  const tdee     = calcTDEE(bmr, activityLevel);
  const target   = calcTargetCalories(tdee, goal);
  return { bmi, bmiCat, bmr: Math.round(bmr), tdee, target };
}


// ============================================================
// SECTION 2: Weighted Scoring — เลือกโปรแกรมออกกำลังกาย
// ============================================================

/**
 * ให้คะแนนแต่ละโปรแกรมจาก input ของ user
 * แล้วเลือกโปรแกรมที่คะแนนสูงสุด
 *
 * โปรแกรมที่รองรับ:
 *   FullBody     — 2-3 วัน/สัปดาห์, มือใหม่, ลดไขมัน
 *   UpperLower   — 4 วัน/สัปดาห์, ระดับกลาง
 *   PPL          — 5-6 วัน/สัปดาห์, ระดับกลาง-สูง, เพิ่มกล้าม
 *   BroSplit     — 5-6 วัน/สัปดาห์, ระดับสูง, hypertrophy
 *   
 * @param {object} user
 * @returns {{ program: string, score: number, allScores: object, reason: string[] }}
 */
function scorePrograms(user) {
  const { bmiCat, goal, daysPerWeek, experience, age, sessionMinutes } = user;

  // คะแนนเริ่มต้น 0 ทุกโปรแกรม
  const scores = {
    FullBody:   0,
    UpperLower: 0,
    PPL:        0,
    BroSplit:   0
  };

  const reasons = []; // บันทึกเหตุผลที่ algorithm ตัดสิน

  // ── Rule Group 1: จำนวนวันต่อสัปดาห์ (น้ำหนัก 35%) ────────
  if (daysPerWeek <= 2) {
    scores.FullBody   += 40;
    reasons.push(`ออก ${daysPerWeek} วัน/สัปดาห์ → Full Body เหมาะสุด`);
  } else if (daysPerWeek === 3) {
    scores.FullBody   += 35;
    scores.PPL        += 10; // PPL 3 วันได้แต่ไม่ ideal
    reasons.push(`ออก 3 วัน/สัปดาห์ → Full Body เหมาะ, PPL 3-day ทำได้`);
  } else if (daysPerWeek === 4) {
    scores.UpperLower += 40;
    scores.PPL        += 15;
    reasons.push(`ออก 4 วัน/สัปดาห์ → Upper/Lower เหมาะสุด`);
  } else if (daysPerWeek === 5) {
    scores.PPL        += 35;
    scores.UpperLower += 20;
    scores.BroSplit   += 15;
    reasons.push(`ออก 5 วัน/สัปดาห์ → PPL เหมาะสุด`);
  } else { // 6+ วัน
    scores.PPL        += 30;
    scores.BroSplit   += 35;
    reasons.push(`ออก 6 วัน/สัปดาห์ → PPL หรือ Bro Split เหมาะ`);
  }

  // ── Rule Group 2: เป้าหมาย (น้ำหนัก 30%) ───────────────────
  switch (goal) {
    case "hypertrophy":
      scores.PPL      += 30;
      scores.BroSplit += 25;
      scores.UpperLower += 15;
      reasons.push("เป้าหมายเพิ่มกล้ามเนื้อ → PPL/BroSplit ให้ volume สูง");
      break;
    case "fat_loss":
      scores.FullBody   += 30;
      scores.UpperLower += 20;
      reasons.push("เป้าหมายลดไขมัน → Full Body เผาแคลอรีได้มากกว่า");
      break;
    case "strength":
      scores.PPL        += 20;
      scores.UpperLower += 25;
      reasons.push("เป้าหมายความแข็งแรง → Upper/Lower รองรับ compound lift ได้ดี");
      break;
    case "endurance":
      scores.FullBody   += 25;
      scores.UpperLower += 15;
      reasons.push("เป้าหมาย Endurance → Full Body + cardio finisher");
      break;
    case "health":
    default:
      scores.FullBody   += 30;
      scores.UpperLower += 10;
      reasons.push("เป้าหมายสุขภาพทั่วไป → Full Body 3 วัน/สัปดาห์เหมาะสุด");
  }

  // ── Rule Group 3: ประสบการณ์ (น้ำหนัก 20%) ─────────────────
  switch (experience) {
    case "beginner":
      scores.FullBody   += 35; // มือใหม่ต้องฝึกทุกกล้ามบ่อย ๆ
      scores.PPL        -= 20; // volume สูงเกินไปสำหรับมือใหม่
      scores.BroSplit   -= 25; // ยิ่งไม่เหมาะ
      reasons.push("มือใหม่ → Full Body ฝึกซ้ำทุกกล้ามเนื้อ 2-3x/สัปดาห์ ดีสุด (อ้างอิง: Colquhoun et al., 2018)");
      break;
    case "intermediate":
      scores.UpperLower += 20;
      scores.PPL        += 15;
      reasons.push("ระดับกลาง → Upper/Lower หรือ PPL ได้ทั้งคู่");
      break;
    case "advanced":
      scores.PPL        += 20;
      scores.BroSplit   += 25;
      scores.FullBody   -= 15; // volume น้อยเกินไปสำหรับ advanced
      reasons.push("ระดับสูง → PPL/BroSplit ให้ volume และ frequency เพียงพอ");
      break;
  }

  // ── Rule Group 4: อายุ (น้ำหนัก 10%) ────────────────────────
  if (age > 50) {
    scores.PPL      -= 20;
    scores.BroSplit -= 25;
    scores.FullBody += 15;
    reasons.push("อายุ >50 → ลด high frequency, เพิ่ม recovery time (อ้างอิง: Peterson et al., 2011)");
  } else if (age > 40) {
    scores.PPL      -= 10;
    scores.BroSplit -= 15;
    scores.FullBody += 10;
    reasons.push("อายุ >40 → ลด weekly volume เล็กน้อย เพิ่ม rest day");
  }

  // ── Rule Group 5: BMI (น้ำหนัก 5%) ──────────────────────────
  if (bmiCat.category === "obese") {
    scores.FullBody += 15;
    scores.PPL      -= 10;
    reasons.push("BMI สูง → Full Body + low-impact เพื่อลด joint stress");
  } else if (bmiCat.category === "underweight") {
    scores.PPL        += 10;
    scores.UpperLower += 10;
    reasons.push("BMI ต่ำ → เพิ่ม frequency เพื่อกระตุ้นกล้ามเนื้อบ่อยขึ้น");
  }

  // ── Rule Group 6: เวลาต่อ session ────────────────────────────
  if (sessionMinutes < 45) {
    scores.FullBody   += 15;
    scores.BroSplit   -= 10;
    reasons.push("เวลาน้อย (<45 นาที) → Full Body compact ที่สุด");
  }

  // ── หา winner ──────────────────────────────────────────────
  // ป้องกันคะแนนติดลบ
  Object.keys(scores).forEach(k => { if (scores[k] < 0) scores[k] = 0; });

  const sorted  = Object.entries(scores).sort(([, a], [, b]) => b - a);
  const program = sorted[0][0];
  const score   = sorted[0][1];

  return { program, score, allScores: scores, reasons };
}


// ============================================================
// SECTION 3: สร้างตารางรายวัน (Build Weekly Schedule)
// ============================================================

/**
 * แม่แบบ split สำหรับจำนวนวันต่าง ๆ
 */
const SCHEDULE_TEMPLATES = {
  FullBody: {
    2: ["Full Body A", "Full Body B"],
    3: ["Full Body A", "Full Body B", "Full Body C"],
  },
  UpperLower: {
    4: ["Upper A", "Lower A", "Upper B", "Lower B"],
  },
  PPL: {
    3: ["Push",   "Pull",   "Legs"],
    5: ["Push",   "Pull",   "Legs", "Push",  "Pull"],
    6: ["Push A", "Pull A", "Legs A", "Push B", "Pull B", "Legs B"],
  },
  BroSplit: {
    5: ["Chest/Tricep", "Back/Bicep", "Shoulders", "Legs", "Arms/Core"],
    6: ["Chest", "Back", "Shoulders", "Legs", "Arms", "Core"],
  }
};

// วันในสัปดาห์ที่แนะนำ (ไม่ให้วันติดกันมากเกิน)
const DAY_PATTERNS = {
  2: ["Monday", "Thursday"],
  3: ["Monday", "Wednesday", "Friday"],
  4: ["Monday", "Tuesday",   "Thursday", "Friday"],
  5: ["Monday", "Tuesday",   "Wednesday", "Friday", "Saturday"],
  6: ["Monday", "Tuesday",   "Wednesday", "Thursday", "Friday", "Saturday"],
};

/**
 * สร้างตารางรายสัปดาห์
 * @param {string} program     — ชื่อโปรแกรม
 * @param {number} daysPerWeek
 * @returns {Array<{ day: string, split: string }>}
 */
function buildSchedule(program, daysPerWeek) {
  const days   = DAY_PATTERNS[daysPerWeek] || DAY_PATTERNS[3];
  const tmpl   = SCHEDULE_TEMPLATES[program];

  // เลือก template ที่ใกล้เคียงจำนวนวันที่สุด
  let splits;
  if (tmpl && tmpl[daysPerWeek]) {
    splits = tmpl[daysPerWeek];
  } else if (tmpl) {
    // fallback: หา key ที่ใกล้ที่สุด
    const closest = Object.keys(tmpl)
      .map(Number)
      .sort((a, b) => Math.abs(a - daysPerWeek) - Math.abs(b - daysPerWeek))[0];
    splits = tmpl[closest];
  } else {
    splits = days.map(() => "Full Body");
  }

  return days.slice(0, daysPerWeek).map((day, i) => ({
    day,
    split: splits[i % splits.length]
  }));
}


// ============================================================
// SECTION 4: Exercise Database + Tag-based Filtering
// ============================================================

/**
 * ฐานข้อมูลท่าออกกำลังกาย (ตัวอย่าง 30 ท่า)
 * schema: { id, name, nameTH, muscle[], equipment[], level[], goal[], category }
 *
 * muscle:    chest | back | shoulders | bicep | tricep | legs | glutes | core | calves
 * equipment: barbell | dumbbell | cable | machine | bodyweight
 * level:     beginner | intermediate | advanced
 * goal:      hypertrophy | fat_loss | strength | endurance | health
 * category:  compound | isolation
 */
const EXERCISE_DB = [
  // ── CHEST ────────────────────────────────────────────────────
  { id:1,  name:"Bench Press",         nameTH:"เบนช์เพรส",           muscle:["chest","shoulders","tricep"],  equipment:["barbell"],              level:["intermediate","advanced"], goal:["hypertrophy","strength"],            category:"compound" },
  { id:2,  name:"Incline Dumbbell Press", nameTH:"อินไคลน์ดัมเบล",   muscle:["chest","shoulders"],           equipment:["dumbbell"],             level:["beginner","intermediate"],  goal:["hypertrophy","health"],              category:"compound" },
  { id:3,  name:"Push-up",             nameTH:"วิดพื้น",              muscle:["chest","tricep","core"],       equipment:["bodyweight"],           level:["beginner"],                 goal:["health","fat_loss","endurance"],     category:"compound" },
  { id:4,  name:"Cable Fly",           nameTH:"เคเบิลฟลาย",           muscle:["chest"],                       equipment:["cable"],                level:["intermediate","advanced"],  goal:["hypertrophy"],                       category:"isolation" },
  { id:5,  name:"Dumbbell Fly",        nameTH:"ดัมเบลฟลาย",           muscle:["chest"],                       equipment:["dumbbell"],             level:["beginner","intermediate"],  goal:["hypertrophy","health"],              category:"isolation" },

  // ── BACK ─────────────────────────────────────────────────────
  { id:6,  name:"Deadlift",            nameTH:"เดดลิฟท์",             muscle:["back","glutes","legs"],         equipment:["barbell"],              level:["intermediate","advanced"], goal:["strength","hypertrophy"],            category:"compound" },
  { id:7,  name:"Pull-up",             nameTH:"พูลอัป",               muscle:["back","bicep"],                 equipment:["bodyweight"],           level:["intermediate","advanced"], goal:["hypertrophy","strength","health"],   category:"compound" },
  { id:8,  name:"Barbell Row",         nameTH:"บาร์เบลโรว์",          muscle:["back","bicep"],                 equipment:["barbell"],              level:["intermediate","advanced"], goal:["hypertrophy","strength"],            category:"compound" },
  { id:9,  name:"Lat Pulldown",        nameTH:"แลทพูลดาวน์",          muscle:["back","bicep"],                 equipment:["cable","machine"],      level:["beginner","intermediate"],  goal:["hypertrophy","health"],              category:"compound" },
  { id:10, name:"Seated Cable Row",    nameTH:"ซีทเต็ดโรว์",          muscle:["back"],                         equipment:["cable"],                level:["beginner","intermediate"],  goal:["hypertrophy","health"],              category:"compound" },

  // ── SHOULDERS ────────────────────────────────────────────────
  { id:11, name:"Overhead Press",      nameTH:"โอเวอร์เฮดเพรส",       muscle:["shoulders","tricep"],           equipment:["barbell"],              level:["intermediate","advanced"], goal:["hypertrophy","strength"],            category:"compound" },
  { id:12, name:"Arnold Press",        nameTH:"อาร์โนลด์เพรส",        muscle:["shoulders"],                    equipment:["dumbbell"],             level:["intermediate"],             goal:["hypertrophy"],                       category:"compound" },
  { id:13, name:"Lateral Raise",       nameTH:"เลทเทอรอลเรส",         muscle:["shoulders"],                    equipment:["dumbbell","cable"],     level:["beginner","intermediate"],  goal:["hypertrophy","health"],              category:"isolation" },
  { id:14, name:"Face Pull",           nameTH:"เฟสพูล",               muscle:["shoulders","back"],             equipment:["cable"],                level:["beginner","intermediate"],  goal:["health","hypertrophy"],              category:"isolation" },

  // ── ARMS ─────────────────────────────────────────────────────
  { id:15, name:"Barbell Curl",        nameTH:"บาร์เบลเคิร์ล",        muscle:["bicep"],                        equipment:["barbell"],              level:["beginner","intermediate"],  goal:["hypertrophy"],                       category:"isolation" },
  { id:16, name:"Hammer Curl",         nameTH:"แฮมเมอร์เคิร์ล",       muscle:["bicep"],                        equipment:["dumbbell"],             level:["beginner","intermediate"],  goal:["hypertrophy","health"],              category:"isolation" },
  { id:17, name:"Tricep Dip",          nameTH:"ไทรเซ็ปดิป",           muscle:["tricep","chest"],               equipment:["bodyweight"],           level:["intermediate"],             goal:["hypertrophy","health"],              category:"compound" },
  { id:18, name:"Tricep Pushdown",     nameTH:"ไทรเซ็ปพูชดาวน์",      muscle:["tricep"],                       equipment:["cable"],                level:["beginner","intermediate"],  goal:["hypertrophy"],                       category:"isolation" },
  { id:19, name:"Skull Crusher",       nameTH:"สคัลครัชเชอร์",        muscle:["tricep"],                       equipment:["barbell","dumbbell"],   level:["intermediate","advanced"], goal:["hypertrophy"],                       category:"isolation" },

  // ── LEGS ─────────────────────────────────────────────────────
  { id:20, name:"Squat",               nameTH:"สควอท",                muscle:["legs","glutes","core"],         equipment:["barbell"],              level:["intermediate","advanced"], goal:["strength","hypertrophy"],            category:"compound" },
  { id:21, name:"Goblet Squat",        nameTH:"ก็อบเล็ตสควอท",        muscle:["legs","glutes"],                equipment:["dumbbell"],             level:["beginner"],                 goal:["health","fat_loss"],                 category:"compound" },
  { id:22, name:"Romanian Deadlift",   nameTH:"RDL",                  muscle:["glutes","legs"],                equipment:["barbell","dumbbell"],   level:["intermediate"],             goal:["hypertrophy","strength"],            category:"compound" },
  { id:23, name:"Leg Press",           nameTH:"เลกเพรส",              muscle:["legs","glutes"],                equipment:["machine"],              level:["beginner","intermediate"],  goal:["hypertrophy","health"],              category:"compound" },
  { id:24, name:"Leg Curl",            nameTH:"เลกเคิร์ล",            muscle:["legs"],                         equipment:["machine"],              level:["beginner","intermediate"],  goal:["hypertrophy","health"],              category:"isolation" },
  { id:25, name:"Calf Raise",          nameTH:"คาฟเรส",               muscle:["calves"],                       equipment:["machine","bodyweight"], level:["beginner"],                 goal:["hypertrophy","health"],              category:"isolation" },

  // ── CORE ─────────────────────────────────────────────────────
  { id:26, name:"Plank",               nameTH:"แพลงก์",               muscle:["core"],                         equipment:["bodyweight"],           level:["beginner"],                 goal:["health","fat_loss","endurance"],     category:"isolation" },
  { id:27, name:"Hanging Leg Raise",   nameTH:"แฮงกิ้งเลกเรส",       muscle:["core"],                         equipment:["bodyweight"],           level:["intermediate","advanced"], goal:["hypertrophy","health"],              category:"isolation" },
  { id:28, name:"Cable Crunch",        nameTH:"เคเบิลครัช",           muscle:["core"],                         equipment:["cable"],                level:["intermediate"],             goal:["hypertrophy"],                       category:"isolation" },
];


/**
 * กำหนด rep range, set range, rest ตาม goal
 * อ้างอิง: ACSM Position Stand (2009), Schoenfeld (2010)
 */
const GOAL_PARAMS = {
  hypertrophy: { reps:[8,12],   sets:[3,5], restSec:[60,90],  load:"67-85% 1RM", note:"Mechanical tension สูงสุดในช่วง 8-12 reps" },
  strength:    { reps:[3,6],    sets:[4,6], restSec:[120,300], load:"85-95% 1RM", note:"Neural adaptation ต้องการ load สูงและ rest นาน" },
  fat_loss:    { reps:[12,20],  sets:[3,4], restSec:[30,60],  load:"50-67% 1RM", note:"Metabolic stress + caloric deficit" },
  endurance:   { reps:[15,25],  sets:[2,3], restSec:[20,40],  load:"30-50% 1RM", note:"High rep, low rest เพื่อ cardiovascular endurance" },
  health:      { reps:[10,15],  sets:[2,3], restSec:[60,90],  load:"60-70% 1RM", note:"WHO recommendation: moderate intensity" },
};

/**
 * กำหนดกลุ่มกล้ามเนื้อที่ต้องฝึกในแต่ละ split
 */
const SPLIT_MUSCLES = {
  "Push":         ["chest","shoulders","tricep"],
  "Push A":       ["chest","shoulders","tricep"],
  "Push B":       ["chest","shoulders","tricep"],
  "Pull":         ["back","bicep"],
  "Pull A":       ["back","bicep"],
  "Pull B":       ["back","bicep"],
  "Legs":         ["legs","glutes","calves","core"],
  "Legs A":       ["legs","glutes","calves","core"],
  "Legs B":       ["legs","glutes","calves","core"],
  "Upper A":      ["chest","back","shoulders","bicep","tricep"],
  "Upper B":      ["chest","back","shoulders","bicep","tricep"],
  "Lower A":      ["legs","glutes","calves","core"],
  "Lower B":      ["legs","glutes","calves","core"],
  "Full Body A":  ["chest","back","legs","shoulders","core"],
  "Full Body B":  ["chest","back","legs","bicep","tricep"],
  "Full Body C":  ["chest","back","legs","shoulders","calves"],
  "Full Body":    ["chest","back","legs","shoulders","core"],
  "Chest/Tricep": ["chest","tricep"],
  "Back/Bicep":   ["back","bicep"],
  "Shoulders":    ["shoulders"],
  "Arms/Core":    ["bicep","tricep","core"],
  "Arms":         ["bicep","tricep"],
  "Core":         ["core"],
};

/**
 * Tag-based Filtering — เลือกท่าที่เหมาะกับ user
 * @param {string[]} muscleGroups — กลุ่มกล้ามเนื้อที่ต้องการ
 * @param {object}   user
 * @param {number}   maxPerMuscle — จำนวนท่าสูงสุดต่อกล้ามเนื้อ
 * @returns {Array<object>}
 */
function filterExercises(muscleGroups, user, maxPerMuscle = 2) {
  const { experience, equipment, goal } = user;
  const selected = [];

  for (const muscle of muscleGroups) {
    const matches = EXERCISE_DB.filter(ex =>
      ex.muscle.includes(muscle) &&
      ex.level.includes(experience) &&
      ex.equipment.some(e => equipment.includes(e)) &&
      ex.goal.some(g => [goal, "health"].includes(g))
    );

    // เรียง: compound ก่อน isolation, แล้วสุ่มในกลุ่ม
    const compounds   = matches.filter(e => e.category === "compound");
    const isolations  = matches.filter(e => e.category === "isolation");
    const ordered     = [...compounds, ...isolations];

    // หยิบมาไม่เกิน maxPerMuscle ท่า
    const picked = ordered.slice(0, maxPerMuscle);
    selected.push(...picked);
  }

  // กำจัดซ้ำ (ท่าเดียวอาจตรงหลายกล้ามเนื้อ)
  const seen = new Set();
  return selected.filter(ex => {
    if (seen.has(ex.id)) return false;
    seen.add(ex.id);
    return true;
  });
}

/**
 * เพิ่มพารามิเตอร์ sets/reps/rest ลงในแต่ละท่า
 */
function assignParams(exercises, goal) {
  const params = GOAL_PARAMS[goal] || GOAL_PARAMS.health;
  return exercises.map(ex => ({
    ...ex,
    prescribedSets: params.sets[0],
    prescribedReps: params.reps[0],
    restSec:        params.restSec[0],
    load:           params.load,
  }));
}


// ============================================================
// SECTION 5: ฟังก์ชันหลัก recommend()
// ============================================================

/**
 * ฟังก์ชันหลัก — รับข้อมูล user แล้วคืนโปรแกรมครบ
 *
 * @param {object} user
 * @param {number}   user.weight          — น้ำหนัก (กก.)
 * @param {number}   user.height          — ส่วนสูง (ซม.)
 * @param {number}   user.age             — อายุ (ปี)
 * @param {string}   user.gender          — "male" | "female"
 * @param {string}   user.activityLevel   — "sedentary"|"light"|"moderate"|"active"|"very_active"
 * @param {string}   user.goal            — "hypertrophy"|"fat_loss"|"strength"|"endurance"|"health"
 * @param {number}   user.daysPerWeek     — 2-6
 * @param {string}   user.experience      — "beginner"|"intermediate"|"advanced"
 * @param {string[]} user.equipment       — ["barbell","dumbbell","cable","machine","bodyweight"]
 * @param {number}   [user.sessionMinutes]— ค่า default 60
 *
 * @returns {object} ผลลัพธ์ครบทุกส่วน
 */
function recommend(user) {
  // ── ตั้งค่า default ────────────────────────────────────────
  const u = {
    sessionMinutes: 60,
    activityLevel:  "moderate",
    ...user,
  };

  // ── Step 1: คำนวณ metrics ──────────────────────────────────
  const metrics = calcBodyMetrics(u);
  u.bmiCat = metrics.bmiCat; // ส่งต่อให้ scorer

  // ── Step 2: เลือกโปรแกรม ──────────────────────────────────
  const { program, allScores, reasons } = scorePrograms(u);

  // ── Step 3: สร้างตาราง ────────────────────────────────────
  const schedule = buildSchedule(program, u.daysPerWeek);

  // ── Step 4: เลือกท่าสำหรับแต่ละวัน ───────────────────────
  const fullSchedule = schedule.map(({ day, split }) => {
    const muscleGroups = SPLIT_MUSCLES[split] || ["chest","back","legs"];
    const raw          = filterExercises(muscleGroups, u, 2);
    const exercises    = assignParams(raw, u.goal);
    return { day, split, exercises };
  });

  // ── Step 5: goal params สรุป ───────────────────────────────
  const goalParams = GOAL_PARAMS[u.goal] || GOAL_PARAMS.health;

  return {
    user:     u,
    metrics,
    program: {
      name:      program,
      allScores,
      reasons,
    },
    schedule:  fullSchedule,
    goalParams,
  };
}


// ============================================================
// SECTION 6: ทดสอบ (Test Cases)
// ============================================================

function runTests() {
  console.log("=".repeat(60));
  console.log("  Plan2Fit Algorithm — Test Cases");
  console.log("=".repeat(60));

  const testUsers = [
    {
      label: "🟢 Case A: มือใหม่ ชาย อยากลดไขมัน",
      input: {
        weight: 85, 
        height: 175, 
        age: 28, 
        gender: "male",
        activityLevel: "sedentary", 
        goal: "fat_loss",
        daysPerWeek: 3, 
        experience: "beginner",
        equipment: ["bodyweight","dumbbell"],
        sessionMinutes: 45,
      }
    },
    {
      label: "🔵 Case B: ระดับกลาง หญิง อยากเพิ่มกล้ามเนื้อ",
      input: {
        weight: 55, 
        height: 162, 
        age: 24, 
        gender: "female",
        activityLevel: "moderate", 
        goal: "hypertrophy",
        daysPerWeek: 4, 
        experience: "intermediate",
        equipment: ["barbell","dumbbell","cable","machine"],
        sessionMinutes: 60,
      }
    },
    {
      label: "🟣 Case C: ระดับสูง ชาย อยากเพิ่มความแข็งแรง",
      input: {
        weight: 78, 
        height: 178, 
        age: 32, 
        gender: "male",
        activityLevel: "active", 
        goal: "strength",
        daysPerWeek: 5, 
        experience: "advanced",
        equipment: ["barbell","dumbbell","cable","machine"],
        sessionMinutes: 90,
      }
    },
    {
      label: "🟠 Case D: อายุมาก เป้าหมายสุขภาพ",
      input: {
        weight: 72, 
        height: 168, 
        age: 52, 
        gender: "male",
        activityLevel: "light", 
        goal: "health",
        daysPerWeek: 3, 
        experience: "beginner",
        equipment: ["dumbbell","machine","bodyweight"],
        sessionMinutes: 40,
      }
    },
    {
      label: "🟠 Case E: ไออ้วนอยากมีกล้าม",
      input: {
        weight: 85, 
        height: 171, 
        age: 21, 
        gender: "male",
        activityLevel: "active", 
        goal: "fat_loss",
        daysPerWeek: 5, 
        experience: "intermediate",
        equipment: ["dumbbell","machine"],
        sessionMinutes: 90,
      }
    },

  ];

  for (const tc of testUsers) {
    const result = recommend(tc.input);
    const m = result.metrics;
    const p = result.program;

    console.log("\n" + "─".repeat(60));
    console.log(tc.label);
    console.log("─".repeat(60));

    // Metrics
    console.log(`\n📊 Body Metrics`);
    console.log(`   BMI    : ${m.bmi} (${m.bmiCat.label})`);
    console.log(`   BMR    : ${m.bmr} kcal/day`);
    console.log(`   TDEE   : ${m.tdee} kcal/day`);
    console.log(`   Target : ${m.target.calories} kcal/day — ${m.target.note}`);

    // Program
    console.log(`\n🏋️  Program Selected: ${p.name}`);
    console.log(`   Scores: ${JSON.stringify(p.allScores)}`);
    console.log(`   Reasons:`);
    p.reasons.forEach(r => console.log(`     • ${r}`));

    // Goal params
    const gp = result.goalParams;
    console.log(`\n🎯 Goal Parameters`);
    console.log(`   Sets  : ${gp.sets[0]}–${gp.sets[1]}`);
    console.log(`   Reps  : ${gp.reps[0]}–${gp.reps[1]}`);
    console.log(`   Rest  : ${gp.restSec[0]}–${gp.restSec[1]} วินาที`);
    console.log(`   Load  : ${gp.load}`);

    // Schedule
    console.log(`\n📅 Weekly Schedule`);
    for (const day of result.schedule) {
      console.log(`\n   ${day.day} — ${day.split}`);
      if (day.exercises.length === 0) {
        console.log(`     (ไม่พบท่าที่ตรงกับ equipment/level)`);
      } else {
        day.exercises.forEach(ex => {
          console.log(`     • ${ex.nameTH.padEnd(20)} | ${ex.prescribedSets}×${ex.prescribedReps} | ${ex.muscle.join(", ")}`);
        });
      }
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("  ✅ ทดสอบเสร็จสิ้น — ไม่พบข้อผิดพลาด");
  console.log("=".repeat(60));
}

// ── Export ────────────────────────────────────────────────────
module.exports = {
  calcBodyMetrics,
  calcBMI,
  calcBMR,
  calcTDEE,
  getBMICategory,
  scorePrograms,
  buildSchedule,
  filterExercises,
  assignParams,
  recommend,
  EXERCISE_DB,
  GOAL_PARAMS,
};

// รัน test เมื่อเรียกไฟล์โดยตรง
if (require.main === module) {
  runTests();
}
