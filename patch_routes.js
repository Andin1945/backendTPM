const fs = require("fs");

const file = "server.js";
let code = fs.readFileSync(file, "utf8");

const api = `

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
  db.query(
    "DELETE FROM transactions WHERE id = ?",
    [req.params.id],
    (err) => {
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
    }
  );
});

app.post("/set-pin", async (req, res) => {
  const { user_id, pin } = req.body;

  if (!user_id || !pin || pin.length !== 6) {
    return res.json({
      success: false,
      message: "PIN harus 6 digit",
    });
  }

  const pinHash = await bcrypt.hash(pin, 10);

  db.query(
    "UPDATE users SET pin_hash = ? WHERE id = ?",
    [pinHash, user_id],
    (err) => {
      if (err) {
        return res.json({
          success: false,
          message: "Gagal simpan PIN",
        });
      }

      res.json({
        success: true,
        message: "PIN berhasil dibuat",
      });
    }
  );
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
        return res.json({
          success: false,
          message: "User tidak ditemukan",
        });
      }

      if (!users[0].pin_hash) {
        return res.json({
          success: false,
          message: "PIN belum dibuat",
        });
      }

      const validPin = await bcrypt.compare(pin, users[0].pin_hash);

      if (!validPin) {
        return res.json({
          success: false,
          message: "PIN salah",
        });
      }

      db.query(
        "INSERT INTO transfers (user_id, phone, amount, note) VALUES (?, ?, ?, ?)",
        [user_id, phone, amount, note || ""],
        (err) => {
          if (err) {
            return res.json({
              success: false,
              message: "Gagal transfer",
            });
          }

          db.query(
            "INSERT INTO transactions (user_id, title, amount, type) VALUES (?, ?, ?, ?)",
            [user_id, "Transfer ke " + phone, amount, "expense"],
            (err2) => {
              if (err2) {
                return res.json({
                  success: false,
                  message: "Gagal simpan riwayat transaksi",
                });
              }

              res.json({
                success: true,
                message: "Transfer berhasil",
              });
            }
          );
        }
      );
    }
  );
});
`;

if (!code.includes('app.post("/transactions"')) {
  code = code.replace("app.listen(process.env.PORT", api + "\napp.listen(process.env.PORT");
  fs.writeFileSync(file, code);
  console.log("API transaksi, transfer, dan PIN berhasil ditambahkan");
} else {
  console.log("API sudah ada, tidak ditambahkan ulang");
}
