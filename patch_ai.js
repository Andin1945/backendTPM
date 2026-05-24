const fs = require("fs");
const file = "server.js";
let code = fs.readFileSync(file, "utf8");

if (!code.includes('const OpenAI = require("openai")')) {
  code = code.replace(
    'require("dotenv").config();',
    'require("dotenv").config();\nconst OpenAI = require("openai");\n\nconst openai = new OpenAI({\n  apiKey: process.env.OPENAI_API_KEY,\n});'
  );
}

const route = `

app.post("/ai/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || message.trim() === "") {
      return res.json({
        success: false,
        message: "Pesan tidak boleh kosong",
      });
    }

    const completion = await openai.chat.completions.create({
      model: process.env.AI_MODEL || "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "Kamu adalah SmartPay AI, asisten keuangan digital Indonesia. Fokus membantu user tentang e-wallet, transaksi aman, anti penipuan, phishing, OTP, transfer aman, keamanan akun, dan edukasi finansial. Jawab dengan bahasa Indonesia yang jelas, singkat, dan mudah dipahami.",
        },
        {
          role: "user",
          content: message,
        },
      ],
      max_tokens: 350,
    });

    res.json({
      success: true,
      reply: completion.choices[0].message.content,
    });
  } catch (e) {
    console.log("AI Error:", e);

    res.status(500).json({
      success: false,
      message: "AI gagal merespon",
    });
  }
});
`;

if (!code.includes('app.post("/ai/chat"')) {
  code = code.replace("const PORT = process.env.PORT || 3000;", route + "\nconst PORT = process.env.PORT || 3000;");
}

fs.writeFileSync(file, code);
console.log("Endpoint AI berhasil ditambahkan");
