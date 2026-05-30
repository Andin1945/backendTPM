const fs = require("fs");
const file = "server.js";
let code = fs.readFileSync(file, "utf8");

if (!code.includes('const axios = require("axios");')) {
  code = code.replace(
    'const cors = require("cors");',
    'const cors = require("cors");\nconst axios = require("axios");'
  );
}

const aiBlock = `
async function askGemini(message, history = []) {
  const chatHistory = Array.isArray(history)
    ? history.map((item) => ({
        role: item.role === "user" ? "user" : "model",
        parts: [{ text: item.message || "" }],
      }))
    : [];

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      ...chatHistory,
      {
        role: "user",
        parts: [{ text: message }],
      },
    ],
    config: {
      systemInstruction:
        "Kamu adalah SmartPay AI, asisten keuangan digital Indonesia. Jawab semua topik keuangan secara luas: e-wallet, transaksi digital, keamanan akun, penipuan, phishing, OTP, budgeting, tabungan, pemasukan, pengeluaran, investasi dasar, utang, cicilan, dana darurat, bisnis kecil, pajak dasar, dan perencanaan finansial pribadi. Jawab ramah, jelas, praktis, dan nyambung dengan percakapan sebelumnya.",
      maxOutputTokens: 800,
    },
  });

  return response.text;
}

async function askGroq(message, history = []) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY belum diisi");
  }

  const messages = [
    {
      role: "system",
      content:
        "Kamu adalah SmartPay AI, asisten keuangan digital Indonesia. Jawab semua topik keuangan secara luas, ramah, jelas, praktis, dan nyambung dengan percakapan sebelumnya.",
    },
    ...history.map((item) => ({
      role: item.role === "user" ? "user" : "assistant",
      content: item.message || "",
    })),
    {
      role: "user",
      content: message,
    },
  ];

  const res = await axios.post(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      model: "llama-3.1-8b-instant",
      messages,
      max_tokens: 800,
      temperature: 0.7,
    },
    {
      headers: {
        Authorization: \`Bearer \${process.env.GROQ_API_KEY}\`,
        "Content-Type": "application/json",
      },
      timeout: 30000,
    }
  );

  return res.data.choices[0].message.content;
}

async function askOpenRouter(message, history = []) {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY belum diisi");
  }

  const messages = [
    {
      role: "system",
      content:
        "Kamu adalah SmartPay AI, asisten keuangan digital Indonesia. Jawab semua topik keuangan secara luas, ramah, jelas, praktis, dan nyambung dengan percakapan sebelumnya.",
    },
    ...history.map((item) => ({
      role: item.role === "user" ? "user" : "assistant",
      content: item.message || "",
    })),
    {
      role: "user",
      content: message,
    },
  ];

  const res = await axios.post(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      model: "meta-llama/llama-3.1-8b-instruct:free",
      messages,
      max_tokens: 800,
      temperature: 0.7,
    },
    {
      headers: {
        Authorization: \`Bearer \${process.env.OPENROUTER_API_KEY}\`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "SmartPay AI",
      },
      timeout: 30000,
    }
  );

  return res.data.choices[0].message.content;
}

app.post("/ai/chat", async (req, res) => {
  const { message, history } = req.body;

  if (!message || message.trim() === "") {
    return res.json({
      success: false,
      message: "Pesan tidak boleh kosong",
    });
  }

  const providers = [
    { name: "Gemini", fn: askGemini },
    { name: "Groq", fn: askGroq },
    { name: "OpenRouter", fn: askOpenRouter },
  ];

  for (const provider of providers) {
    try {
      const reply = await provider.fn(message, history || []);

      if (reply && reply.trim() !== "") {
        return res.json({
          success: true,
          provider: provider.name,
          reply,
        });
      }
    } catch (e) {
      console.log(provider.name + " Error:", e.message);
    }
  }

  return res.status(500).json({
    success: false,
    message: "Semua layanan AI gagal merespon",
  });
});
`;

code = code.replace(/app\.post\("\/ai\/chat"[\s\S]*?\n\}\);\n\napp\.post\("\/register"/, aiBlock + "\n\napp.post(\"/register\"");

fs.writeFileSync(file, code);
console.log("AI multi-provider berhasil dipasang");
