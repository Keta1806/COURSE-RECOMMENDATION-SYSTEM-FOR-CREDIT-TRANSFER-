# Course Recommendation System for Credit Transfer
> **ระบบแนะนำรายวิชาสำหรับการเทียบโอนหน่วยกิต (React + TypeScript & Flask REST API)** 🎓
> พัฒนาขึ้นโดยใช้เทคโนโลยีประมวลผลภาษาธรรมชาติ (NLP) ด้วยโมเดล Multilingual BERT ร่วมกับระบบวิเคราะห์ความสอดคล้องของคำ (Contextual Word Embeddings Alignment)

---

## 🌟 ฟีเจอร์หลัก (Key Features)

- **การประมวลผลคำอธิบายวิชาด้วย AI (BERT Model):**
  - ใช้โมเดล **`paraphrase-multilingual-MiniLM-L12-v2`** ในการแปลงรายละเอียดรายวิชาให้เป็นความเข้าใจบริบทหลายภาษา (Multilingual Semantic Embeddings)
- **ระบบจับคู่และจัดอันดับใหม่ (Word Alignment & Overlap Re-ranking):**
  - คำนวณความสอดคล้องทีละคำ (Contextual Word Embeddings Similarity Matrix) และจัดอันดับรายวิชาแนะนำที่ดีที่สุด 5 อันดับแรก (Top 5)
- **หน้าจอผู้ใช้งานระดับพรีเมียม (Interactive UI/UX):**
  - ค้นหาด้วย **รหัสวิชา/ชื่อวิชา** (พร้อมแสดงรายการแนะนำแบบ Autocomplete) หรือค้นหาด้วย **คำอธิบายวิชา (Syllabus)**
  - รองรับธีมสว่างและธีมมืด (**Light / Dark Mode**)
  - แสดงผลลัพธ์แบบสอดคล้องคู่ขนาน พร้อมตาราง **Heatmap Matrix** เน้นสีของคู่คำที่ความหมายสอดคล้องกันอย่างชัดเจน
  - **Print Report:** ออกแบบหน้าสำหรับการพิมพ์หรือเซฟผลรายงานการเทียบโอนเป็น PDF ได้อย่างสมบูรณ์
- **ระบบเริ่มเซิร์ฟเวอร์รวดเร็ว (Startup Vector Caching):**
  - มีการคำนวณและแคชข้อมูลเวกเตอร์แบบคงทนถาวรผ่านไฟล์ `.npy` ทำให้หลังจากรันครั้งแรกสำเร็จ การรันเซิร์ฟเวอร์ครั้งถัดไปจะเปิดใช้งานได้ทันทีใน 1 วินาที

---

## 📂 โครงสร้างโฟลเดอร์ (Project Structure)

```text
COURSE-RECOMMENDATION-SYSTEM/
├── backend/                  # ส่วนของบริการหลังบ้าน (Flask REST API)
│   ├── cache/                # เก็บไฟล์เวกเตอร์แคช (.npy) *ไม่นำขึ้น Git
│   ├── data.xlsx             # ฐานข้อมูลรายวิชา (Course Database)
│   ├── main.py               # โค้ดหลังบ้าน (Flask API)
│   └── requirements.txt      # รายการไลบรารี Python
├── frontend/                 # ส่วนของบริการหน้าบ้าน (React + TypeScript)
│   ├── src/
│   │   ├── components/       # UI Components (Loader, SearchForm, Results, Matrix)
│   │   ├── App.tsx           # หน้าควบคุมการทำงานหลักและ state
│   │   ├── index.css         # ดีไซน์ระบบและธีมการแสดงผลทั้งหมด
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json          # รายการ dependencies ของ Node.js
│   └── vite.config.ts
├── .gitignore                # จัดการข้ามไฟล์ขยะของ Python และ Node.js
└── README.md                 # เอกสารอธิบายโครงการหลัก
```

---

## ⚙️ ขั้นตอนการติดตั้งและเริ่มต้นใช้งาน (Installation & Setup)

### 1. โคลนคลังเก็บโค้ด (Clone Repository)
```bash
git clone https://github.com/Keta1806/COURSE-RECOMMENDATION-SYSTEM-FOR-CREDIT-TRANSFER-.git
cd COURSE-RECOMMENDATION-SYSTEM-FOR-CREDIT-TRANSFER-
```

---

### 2. รันฝั่งหลังบ้าน (Backend - Flask REST API)

1. เข้าไปที่โฟลเดอร์ backend:
   ```bash
   cd backend
   ```
2. สร้างและเปิดใช้งาน Virtual Environment (แนะนำ):
   ```bash
   # Windows
   python -m venv venv
   .\venv\Scripts\activate

   # macOS/Linux
   python3 -m venv venv
   source venv/bin/activate
   ```
3. ติดตั้งไลบรารี Python:
   ```bash
   pip install -r requirements.txt
   ```
4. เริ่มรันเซิร์ฟเวอร์หลังบ้าน:
   ```bash
   python main.py
   ```
   *หมายเหตุ: ในการรันครั้งแรกสุด ระบบจะดาวน์โหลดโมเดล BERT และทำการสร้างไฟล์แคชเวกเตอร์ขึ้นมาใหม่ ซึ่งอาจใช้เวลาประมวลผลประมาณ 3-5 นาที เมื่อระบบพิมพ์คำว่า `โหลดหรือสร้างเวกเตอร์ฐานข้อมูลเสร็จสมบูรณ์!` และรันบน `http://127.0.0.1:5000` แล้ว แปลว่าพร้อมทำงานครับ*

---

### 3. รันฝั่งหน้าบ้าน (Frontend - React + TypeScript)

1. เปิดหน้าต่าง Terminal/Command Prompt ใหม่ (ให้อยู่ที่โฟลเดอร์หลักของโปรเจกต์)
2. เข้าไปที่โฟลเดอร์ frontend:
   ```bash
   cd frontend
   ```
3. ติดตั้ง Node.js Packages:
   ```bash
   npm install
   ```
4. เริ่มรันเซิร์ฟเวอร์หน้าบ้านสำหรับพัฒนา:
   ```bash
   npm run dev
   ```
5. เปิดเบราว์เซอร์แล้วเข้าสู่ระบบที่:
   👉 **[http://localhost:5173](http://localhost:5173)**
