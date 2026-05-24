
const express = require("express");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
require("dotenv").config();

const { GoogleGenAI } = require("@google/genai");

const app = express();
app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

db.connect((err) => {
  if (err) console.log("MySQL Error:", err);
  else console.log("MySQL Connected");
});

app.get("/", (req, res) => {
  res.json({ message: "SmartPay API berjalan" });
});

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
             "Kamu adalah SmartPay AI, asisten keuangan digital Indonesia. Kamu membantu pengguna memahami topik keuangan secara luas, termasuk e-wallet, transaksi digital, keamanan akun, modus penipuan, phishing, OTP, budgeting, tabungan, pengeluaran, pemasukan, investasi dasar, utang, cicilan, dana darurat, literasi keuangan, dan perencanaan finansial pribadi. Jawab dengan bahasa Indonesia yang jelas, ramah, praktis, dan mudah dipahami. Jangan memberikan janji keuntungan pasti, jangan menyuruh pengguna mengambil risiko tinggi, dan selalu sarankan pengguna berhati-hati serta memverifikasi informasi penting. Jika pertanyaan berkaitan dengan keputusan finansial besar, berikan edukasi umum dan sarankan konsultasi dengan pihak profesional.",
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

app.post("/register", async (req, res) => {
  const { username, email, phone, access_code } = req.body;

  if (!username || !email || !phone || !access_code) {
    return res.json({ success: false, message: "Semua field wajib diisi" });
  }

  const hash = await bcrypt.hash(access_code, 10);

  db.query(
    "SELECT * FROM users WHERE email = ? OR phone = ?",
    [email, phone],
    (err, result) => {
      if (err) return res.json({ success: false, message: "Server error" });

      if (result.length > 0) {
        return res.json({
          success: false,
          message: "Email atau nomor HP sudah terdaftar",
        });
      }

      db.query(
        "INSERT INTO users (username, email, phone, password, access_code_hash) VALUES (?, ?, ?, ?, ?)",
        [username, email, phone, hash, hash],
        (err) => {
          if (err) {
            console.log(err);
            return res.json({ success: false, message: "Gagal register" });
          }

          res.json({ success: true, message: "Register berhasil" });
        }
      );
    }
  );
});

app.post("/login", (req, res) => {
  const { access_code, phone } = req.body;

  if (!access_code) {
    return res.json({ success: false, message: "Kode akses wajib diisi" });
  }

  let query = "SELECT * FROM users";
  let params = [];

  if (phone && phone.trim() !== "") {
    query = "SELECT * FROM users WHERE phone = ?";
    params = [phone];
  }

  db.query(query, params, async (err, users) => {
    if (err) return res.json({ success: false, message: "Server error" });

    if (users.length === 0) {
      return res.json({
        success: false,
        message: phone ? "Nomor HP tidak ditemukan" : "User tidak ditemukan",
      });
    }

    for (const user of users) {
      const hash = user.access_code_hash || user.password;
      const valid = await bcrypt.compare(access_code, hash);

      if (valid) {
        const token = jwt.sign(
          { id: user.id, email: user.email },
          process.env.JWT_SECRET || "smartpay_secret",
          { expiresIn: "7d" }
        );

        db.query("UPDATE users SET token = ? WHERE id = ?", [token, user.id]);

        return res.json({
          success: true,
          message: "Login berhasil",
          token,
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            phone: user.phone,
            pin_hash: user.pin_hash,
            biometric_enabled: user.biometric_enabled,
          },
        });
      }
    }

    res.json({ success: false, message: "Kode akses salah" });
  });
});

app.get("/profile/:id", (req, res) => {
  db.query(
    "SELECT id, username, email, phone, pin_hash, biometric_enabled, created_at FROM users WHERE id = ?",
    [req.params.id],
    (err, result) => {
      if (err || result.length === 0) {
        return res.json({ success: false, message: "User tidak ditemukan" });
      }

      res.json({ success: true, user: result[0] });
    }
  );
});

app.post("/set-phone", (req, res) => {
  const { user_id, phone } = req.body;

  if (!user_id || !phone) {
    return res.json({ success: false, message: "Nomor HP wajib diisi" });
  }

  db.query("SELECT phone FROM users WHERE id = ?", [user_id], (err, result) => {
    if (err || result.length === 0) {
      return res.json({ success: false, message: "User tidak ditemukan" });
    }

    if (result[0].phone && result[0].phone !== "-") {
      return res.json({
        success: false,
        message: "Nomor HP sudah terdaftar dan tidak bisa diubah",
      });
    }

    db.query(
      "UPDATE users SET phone = ? WHERE id = ?",
      [phone, user_id],
      (err) => {
        if (err) {
          return res.json({ success: false, message: "Gagal simpan nomor HP" });
        }

        res.json({ success: true, message: "Nomor HP berhasil disimpan" });
      }
    );
  });
});

app.post("/change-access-code", async (req, res) => {
  const { user_id, old_code, new_code } = req.body;

  if (!user_id || !old_code || !new_code || new_code.length < 6) {
    return res.json({ success: false, message: "Kode akses minimal 6 digit" });
  }

  db.query(
    "SELECT access_code_hash, password FROM users WHERE id = ?",
    [user_id],
    async (err, result) => {
      if (err || result.length === 0) {
        return res.json({ success: false, message: "User tidak ditemukan" });
      }

      const hash = result[0].access_code_hash || result[0].password;
      const valid = await bcrypt.compare(old_code, hash);

      if (!valid) {
        return res.json({ success: false, message: "Kode akses lama salah" });
      }

      const newHash = await bcrypt.hash(new_code, 10);

      db.query(
        "UPDATE users SET access_code_hash = ?, password = ? WHERE id = ?",
        [newHash, newHash, user_id],
        (err) => {
          if (err) {
            return res.json({
              success: false,
              message: "Gagal ganti kode akses",
            });
          }

          res.json({ success: true, message: "Kode akses berhasil diganti" });
        }
      );
    }
  );
});

app.post("/set-pin", async (req, res) => {
  const { user_id, pin } = req.body;

  if (!user_id || !pin || pin.length !== 6) {
    return res.json({ success: false, message: "PIN harus 6 digit" });
  }

  const hash = await bcrypt.hash(pin, 10);

  db.query(
    "UPDATE users SET pin_hash = ? WHERE id = ?",
    [hash, user_id],
    (err) => {
      if (err) return res.json({ success: false, message: "Gagal simpan PIN" });
      res.json({ success: true, message: "PIN berhasil dibuat" });
    }
  );
});

app.post("/change-pin", async (req, res) => {
  const { user_id, old_pin, new_pin } = req.body;

  if (!user_id || !old_pin || !new_pin || new_pin.length !== 6) {
    return res.json({ success: false, message: "Data PIN tidak valid" });
  }

  db.query(
    "SELECT pin_hash FROM users WHERE id = ?",
    [user_id],
    async (err, result) => {
      if (err || result.length === 0) {
        return res.json({ success: false, message: "User tidak ditemukan" });
      }

      if (!result[0].pin_hash) {
        return res.json({ success: false, message: "PIN belum dibuat" });
      }

      const valid = await bcrypt.compare(old_pin, result[0].pin_hash);

      if (!valid) {
        return res.json({ success: false, message: "PIN lama salah" });
      }

      const newHash = await bcrypt.hash(new_pin, 10);

      db.query(
        "UPDATE users SET pin_hash = ? WHERE id = ?",
        [newHash, user_id],
        (err) => {
          if (err) {
            return res.json({ success: false, message: "Gagal ganti PIN" });
          }

          res.json({ success: true, message: "PIN berhasil diganti" });
        }
      );
    }
  );
});

app.post("/set-biometric", (req, res) => {
  const { user_id, enabled } = req.body;

  if (!user_id) {
    return res.json({ success: false, message: "User ID wajib ada" });
  }

  db.query(
    "UPDATE users SET biometric_enabled = ? WHERE id = ?",
    [enabled ? 1 : 0, user_id],
    (err) => {
      if (err) {
        return res.json({
          success: false,
          message: "Gagal update biometric",
        });
      }

      res.json({
        success: true,
        message: "Status biometric berhasil diupdate",
      });
    }
  );
});

app.post("/transactions", (req, res) => {
  const { user_id, title, amount, type } = req.body;

  if (!user_id || !title || !amount || !type) {
    return res.json({
      success: false,
      message: "Data transaksi tidak lengkap",
    });
  }

  db.query(
    "INSERT INTO transactions (user_id, title, amount, type) VALUES (?, ?, ?, ?)",
    [user_id, title, amount, type],
    (err) => {
      if (err) {
        console.log(err);
        return res.json({
          success: false,
          message: "Gagal tambah transaksi",
        });
      }

      res.json({
        success: true,
        message: "Transaksi berhasil ditambahkan",
      });
    }
  );
});

app.get("/transactions/:user_id", (req, res) => {
  db.query(
    "SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC",
    [req.params.user_id],
    (err, result) => {
      if (err) {
        console.log(err);
        return res.json({
          success: false,
          message: "Gagal ambil transaksi",
        });
      }

      res.json({
        success: true,
        data: result,
      });
    }
  );
});

app.delete("/transactions/:id", (req, res) => {
  db.query("DELETE FROM transactions WHERE id = ?", [req.params.id], (err) => {
    if (err) {
      return res.json({
        success: false,
        message: "Gagal hapus transaksi",
      });
    }

    res.json({
      success: true,
      message: "Transaksi dihapus",
    });
  });
});

app.post("/transfer", (req, res) => {
  const { user_id, phone, amount, note, pin } = req.body;

  if (!user_id || !phone || !amount || !pin) {
    return res.json({
      success: false,
      message: "Data transfer tidak lengkap",
    });
  }

  db.query(
    "SELECT pin_hash FROM users WHERE id = ?",
    [user_id],
    async (err, users) => {
      if (err || users.length === 0) {
        return res.json({ success: false, message: "User tidak ditemukan" });
      }

      if (!users[0].pin_hash) {
        return res.json({ success: false, message: "PIN belum dibuat" });
      }

      const validPin = await bcrypt.compare(pin, users[0].pin_hash);

      if (!validPin) {
        return res.json({ success: false, message: "PIN salah" });
      }

      db.query(
        "INSERT INTO transfers (user_id, phone, amount, note) VALUES (?, ?, ?, ?)",
        [user_id, phone, amount, note || ""],
        (err) => {
          if (err) {
            return res.json({ success: false, message: "Gagal transfer" });
          }

          db.query(
            "INSERT INTO transactions (user_id, title, amount, type) VALUES (?, ?, ?, ?)",
            [user_id, "Transfer ke " + phone, amount, "expense"],
            (err2) => {
              if (err2) {
                return res.json({
                  success: false,
                  message: "Gagal simpan transaksi",
                });
              }

              res.json({ success: true, message: "Transfer berhasil" });
            }
          );
        }
      );
    }
  );
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server jalan di port ${PORT}`);
});
