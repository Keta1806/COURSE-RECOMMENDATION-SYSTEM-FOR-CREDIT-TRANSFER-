# Course Recommendation System for Credit Transfer
> **ระบบแนะนำรายวิชาสำหรับการเทียบโอนหน่วยกิต** 🎓
> พัฒนาขึ้นโดยใช้เทคโนโลยีประมวลผลภาษาธรรมชาติ (NLP) ด้วยโมเดล Multilingual BERT ร่วมกับระบบการวิเคราะห์ความคล้ายคลึงของคำ (Contextual Word Embeddings Alignment)

---

## 🌟 ฟีเจอร์หลัก (Key Features)

- **การค้นหารายวิชา 2 รูปแบบ**:
  - ค้นหาด้วย **รหัสวิชา** หรือ **ชื่อวิชา** เพื่อจับคู่รายวิชาที่ใกล้เคียงที่สุดจากฐานข้อมูล
  - ค้นหาด้วย **คำอธิบายรายวิชา (Course Description)** ที่เขียนขึ้นเอง เพื่อหารายวิชาที่ตรงกันมากที่สุด
- **รองรับ 2 ภาษา (Bilingual Support)**: รองรับการประมวลผลทั้งวิชาภาษาไทย (TH) และภาษาอังกฤษ (EN)
- **การตัดคำและประมวลผลภาษาไทย**: ใช้ `PyThaiNLP` สำหรับช่วยกำจัด Stop Words (คำหยุด) ภาษาไทยก่อนนำไปคำนวณ เพื่อเพิ่มความแม่นยำ
- **โมเดลการประมวลผลระดับสูง (Advanced NLP Model)**:
  - ใช้โมเดล **`paraphrase-multilingual-MiniLM-L12-v2`** จาก Sentence-Transformers เพื่อสร้าง Vector Representation ที่เข้าใจบริบทได้หลากหลายภาษา
- **ระบบจัดอันดับใหม่ (Overlap Re-ranking)**:
  - คำนวณความคล้ายคลึงระหว่างกลุ่มคำเฉพาะ (Contextual Word Embeddings Similarity Matrix)
  - คำนวณหาค่าเปอร์เซ็นต์คำที่มีความหมายทับซ้อนกัน (Overlap %) เพื่อนำมาทำ Re-ranking คัดเลือก 5 อันดับแรก (Top 5) ที่ดีที่สุด

---

## 📂 โครงสร้างโฟลเดอร์ (Project Structure)

```text
├── templates/
│   ├── indextest.html      # หน้าแรกสำหรับค้นหาและกรอกข้อมูล
│   ├── resultsth.html      # หน้าแสดงผลการวิเคราะห์เปรียบเทียบ (ภาษาไทย)
│   └── resultsen.html      # หน้าแสดงผลการวิเคราะห์เปรียบเทียบ (ภาษาอังกฤษ)
├── data.xlsx               # ฐานข้อมูลรายวิชา (Course Database)
├── main.py                 # โค้ดโปรแกรมหลัก (Flask Application)
├── .gitignore              # ไฟล์ข้ามโฟลเดอร์ที่ไม่จำเป็นในการนำขึ้น GitHub
└── README.md               # เอกสารอธิบายโครงการ
```

---

## ⚙️ การติดตั้งและเริ่มต้นใช้งาน (Installation & Setup)

### 1. โคลนคลังเก็บโค้ด (Clone Repository)
```bash
git clone https://github.com/Keta1806/COURSE-RECOMMENDATION-SYSTEM-FOR-CREDIT-TRANSFER-.git
cd COURSE-RECOMMENDATION-SYSTEM-FOR-CREDIT-TRANSFER-
```

### 2. ติดตั้งไลบรารีที่จำเป็น (Dependencies Installation)
แนะนำให้ใช้งานผ่าน Virtual Environment (`venv`):

```bash
# สร้าง virtual environment
python -m venv venv

# เปิดใช้งาน virtual environment (Windows)
.\venv\Scripts\activate

# เปิดใช้งาน virtual environment (macOS/Linux)
source venv/bin/activate
```

ติดตั้งแพ็คเกจที่กำหนดผ่าน pip:
```bash
pip install flask pandas numpy torch scikit-learn transformers pythainlp openpyxl
```

*หมายเหตุ: ในการรันครั้งแรก ระบบจะทำการดาวน์โหลดโมเดล `paraphrase-multilingual-MiniLM-L12-v2` มาเก็บไว้ในเครื่องโดยอัตโนมัติ ซึ่งอาจจะใช้เวลาเล็กน้อยขึ้นอยู่กับความเร็วอินเทอร์เน็ต*

---

## 🚀 วิธีการรันโปรแกรม (Running the App)

เมื่อติดตั้งไลบรารีเสร็จสิ้นแล้ว สามารถรันโปรแกรมได้ด้วยคำสั่ง:

```bash
python main.py
```

จากนั้นเปิดเว็บเบราว์เซอร์ไปที่ลิงก์:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 💡 คำแนะนำเพิ่มเติม (Developer Note)
ในไฟล์ `main.py` บรรทัดที่ 18 มีการระบุพาธไฟล์ข้อมูลแบบคงที่ (Absolute Path):
```python
file_path = r"C:\work\year4\final\data.xlsx"
```
หากต้องการให้โปรแกรมสามารถนำไปรันบนเครื่องอื่นได้สะดวกขึ้น แนะนำให้เปลี่ยนเป็นพาธสัมพัทธ์ (Relative Path) เพื่อดึงไฟล์ `data.xlsx` ในโปรเจกต์โดยตรง ดังนี้:
```python
import os
file_path = os.path.join(os.path.dirname(__file__), "data.xlsx")
```
