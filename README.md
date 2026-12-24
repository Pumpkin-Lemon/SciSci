# SciLearn & Practice for Grade 9 (Vercel Ready)

โครงสร้างโปรเจกต์แยก **Frontend** และ **Backend (Serverless API)** พร้อมระบบ **Multi-Provider AI Fallback** สำหรับนำไปวางบน GitHub และ Deploy บน Vercel

## โครงสร้างไฟล์

```text
scilearn-grade9-vercel/
├── public/
│   └── index.html      # Frontend (หน้าเว็บ, อัปโหลดรูป OCR, สลับโหมด Socratic / Step-by-Step)
├── api/
│   └── tutor.js        # Backend Serverless Function (Gemini -> OpenRouter -> Groq)
├── package.json        # ตั้งค่า ESM
├── vercel.json         # ตั้งค่า Route ให้ Vercel
├── .env.example        # ตัวอย่างตัวแปร Environment
├── .gitignore
└── README.md
```

## ขั้นตอนนำขึ้น GitHub และ Deploy บน Vercel

1. **แตกไฟล์ `.zip`** แล้วสร้าง Repository ใหม่บน GitHub (เช่น `scilearn-grade9`)
2. **อัปโหลดไฟล์ทั้งหมด** (รวมโฟลเดอร์ `public/` และ `api/`) ขึ้น GitHub
3. **เข้าเว็บ Vercel** > กด **Add New Project** > เลือก Import repository ที่เพิ่งสร้าง
4. **ตั้งค่า Environment Variables** ในหน้า Deploy (หรือภายหลังที่ Settings > Environment Variables):
   - `GEMINI_API_KEY` = คีย์จาก Google AI Studio
   - `OPENROUTER_API_KEY` = คีย์จาก OpenRouter (ใส่เพื่อเป็นตัวสำรอง)
   - `GROQ_API_KEY` = คีย์จาก Groq (ใส่เพื่อเป็นตัวสำรองเฉพาะข้อความ)
   *(ใส่แค่ 1 เจ้าก็เริ่มทดสอบได้เลย เจ้าที่ไม่ได้ใส่คีย์ระบบจะข้ามให้อัตโนมัติ)*
5. กด **Deploy** แล้วรอรับลิงก์ `https://...vercel.app` เพื่อคลิกเข้าไปเล่นและส่งตรวจได้เลย!
