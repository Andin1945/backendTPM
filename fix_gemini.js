const fs = require("fs");
const file = "server.js";
let code = fs.readFileSync(file, "utf8");

// hapus import openai
code = code.replace('const OpenAI = require("openai");\n', "");

// hapus init openai
code = code.replace(/const openai = new OpenAI\(\{[\s\S]*?\}\);\n?/g, "");

// tambah gemini kalau belum ada
if (!code.includes('const { GoogleGenAI } = require("@google/genai")')) {
  code = code.replace(
    'require("dotenv").config();',
    'require("dotenv").config();\nconst { GoogleGenAI } = require("@google/genai");\n\nconst ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });'
  );
}

// hapus route ai lama
code = code.replace(/app\.post\("\/ai\/chat"[\s\S]*?\n\}\);\n/g, "");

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

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: message,
      config: {
        systemInstruction:
          "Kamu adalah SmartPay AI, asisten keuangan digital Indonesia. Fokus hanya membantu user tentang e-wallet, transaksi aman, modus penipuan, phishing, OTP, transfer aman, keamanan akun, dan edukasi finansial. Jika pertanyaan di luar topik, arahkan kembali ke topik keuangan digital. Jawab singkat, jelas, dan mudah dipahami.",
        maxOutputTokens: 350,
      },
    });

    res.json({
      success: true,
      reply: response.text,
    });
  } catch (e) {
    console.log("Gemini Error:", e);

    res.status(500).json({
      success: false,
      message: "AI gagal merespon",
    });
  }
});
`;

code = code.replace("const PORT = process.env.PORT || 3000;", route + "\nconst PORT = process.env.PORT || 3000;");

fs.writeFileSync(file, code);
console.log("OpenAI dihapus, Gemini AI berhasil dipasang");
