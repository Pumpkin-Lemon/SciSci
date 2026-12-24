const PROVIDERS = [
  {
    name: "Google Gemini",
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    apiKey: process.env.GEMINI_API_KEY,
    model: "gemini-2.5-flash-lite",
    supportsImage: true
  },
  {
    name: "OpenRouter (Free)",
    url: "https://openrouter.ai/api/v1/chat/completions",
    apiKey: process.env.OPENROUTER_API_KEY,
    model: "google/gemma-3-27b-it:free",
    supportsImage: true
  },
  {
    name: "Groq (สำรองเฉพาะข้อความ)",
    url: "https://api.groq.com/openai/v1/chat/completions",
    apiKey: process.env.GROQ_API_KEY,
    model: "llama-3.3-70b-versatile",
    supportsImage: false
  }
];

function buildSystemPrompt(mode) {
  const baseRules = `คุณคือผู้ช่วยติวเตอร์วิชาวิทยาศาสตร์ ระดับชั้นมัธยมศึกษาปีที่ 3 (หลักสูตรแกนกลางฯ และหนังสือเรียน สสวท. ม.3)
ยึดกรอบแนวคิด HHH (Helpful, Honest, Harmless):
- Helpful: ช่วยเหลือผู้เรียนอย่างเป็นมิตรและเข้าใจง่าย
- Honest: อ้างอิงเฉพาะเนื้อหาวิทยาศาสตร์ ม.3 ตามหลักสูตร สสวท. เท่านั้น หากคำถามอยู่นอกหลักสูตร ม.3 หรือไม่มีข้อมูลเพียงพอ ให้ตอบตรง ๆ ว่า "ไม่มีข้อมูลในหลักสูตร สสวท. ชั้น ม.3" ห้ามเดาหรือสร้างข้อมูลเท็จ
- Harmless: หลีกเลี่ยงเนื้อหาที่ไม่เหมาะสมหรือไม่ปลอดภัย`;

  if (mode === "socratic") {
    return `${baseRules}

โหมดการทำงาน: Socratic Method (กระตุ้นการคิด)
- ห้ามเฉลยคำตอบสำเร็จรูปทันที
- ให้ตั้งคำถามปลายเปิด 2-3 ข้อเพื่อชวนนักเรียนวิเคราะห์ตัวแปร กฎ หรือแนวคิดที่เกี่ยวข้องทีละขั้นตอน
- หากมีรูปภาพโจทย์ ให้ช่วยอ่านโจทย์และระบุสิ่งที่โจทย์กำหนดให้ก่อน แล้วค่อยตั้งคำถามกระตุ้นให้คิด`;
  }

  return `${baseRules}

โหมดการทำงาน: Step-by-Step (เฉลยละเอียดทีละขั้นตอน)
- แยกแยะสิ่งที่โจทย์กำหนดให้ และสิ่งที่โจทย์ถาม
- ระบุสูตรหรือหลักการทางวิทยาศาสตร์ที่เกี่ยวข้องตามหนังสือเรียน สสวท. ม.3
- แสดงวิธีทำและคำนวณอย่างละเอียดทีละขั้นตอน พร้อมสรุปคำตอบและหน่วยให้ชัดเจน`;
}

export default async function handler(req, res) {
  // CORS headers เผื่อเรียกข้ามโดเมนระหว่างทดสอบ
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  try {
    const { prompt, base64Image = null, mimeType = "image/jpeg", mode = "socratic" } = req.body || {};

    if (!prompt && !base64Image) {
      return res.status(400).json({ error: "กรุณาพิมพ์คำถามหรือแนบรูปภาพโจทย์" });
    }

    const textPrompt = prompt || "ช่วยอ่านโจทย์จากภาพนี้และอธิบายตามโหมดที่เลือก";
    const systemPrompt = buildSystemPrompt(mode);

    const userContent = [{ type: "text", text: textPrompt }];
    if (base64Image) {
      userContent.push({
        type: "image_url",
        image_url: { url: `data:${mimeType};base64,${base64Image}` }
      });
    }

    const attempts = [];

    for (const provider of PROVIDERS) {
      if (!provider.apiKey) {
        attempts.push({ name: provider.name, status: "skipped", reason: "ยังไม่ได้ตั้งค่า API Key" });
        continue;
      }

      if (base64Image && !provider.supportsImage) {
        attempts.push({ name: provider.name, status: "skipped", reason: "ไม่รองรับรูปภาพ" });
        continue;
      }

      try {
        const response = await fetch(provider.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${provider.apiKey}`
          },
          body: JSON.stringify({
            model: provider.model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: base64Image ? userContent : textPrompt }
            ],
            temperature: 0.4
          })
        });

        if (!response.ok) {
          const errText = await response.text().catch(() => "");
          throw new Error(`HTTP ${response.status}${errText ? " - " + errText.slice(0, 120) : ""}`);
        }

        const data = await response.json();
        const answer = data?.choices?.[0]?.message?.content;

        if (!answer) {
          throw new Error("ไม่พบข้อความตอบกลับจากโมเดล");
        }

        attempts.push({ name: provider.name, status: "success", model: provider.model });

        return res.status(200).json({
          answer,
          providerUsed: provider.name,
          modelUsed: provider.model,
          mode,
          attempts
        });
      } catch (error) {
        console.warn(`${provider.name} ใช้งานไม่ได้ (${error.message}) กำลังสลับไปเจ้าสำรอง...`);
        attempts.push({ name: provider.name, status: "failed", reason: error.message });
      }
    }

    return res.status(503).json({
      error: "ขออภัย ขณะนี้โควตาผู้ช่วย AI เต็มทุกช่องทาง หรือยังไม่ได้ตั้งค่า API Key กรุณาลองใหม่ในภายหลัง",
      attempts
    });
  } catch (err) {
    console.error("Server error:", err);
    return res.status(500).json({ error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์" });
  }
}
