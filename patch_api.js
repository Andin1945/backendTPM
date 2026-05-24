const fs = require("fs");
let file = "server.js";
let code = fs.readFileSync(file, "utf8");

const api = `

app.post("/transactions", (req, res) => {
  const { user_id, title, amount, type } = req.body;

  if (!user_id || !title || !amount || !type) {
    return res.json({ success: false, message: "Data transaksi tidak lengkap" });
  }

  db.query(
    "INSERT INTO transactions (user_id, title, amount, type) VALUES (?, ?, ?, ?)",
    [user_id, title, amount, type],
    (err) => {
      if (err) return res.json({ success: false, message: "Gagal tambah transaksi" });
      res.json({ success: true, message: "Transaksi berhasil ditambahkan" });
    }
  );
});

app.get("/transactions/:user_id", (req, res) => {
  db.query(
    "SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC",
    [req.params.user_id],
    (err, result) => {
      if (err) return res.json({ success: false, message: "Gagal ambil transaksi" });
      res.json({ success: true, data: result });
    }
  );
});

app.delete("/transactions/:id", (req, res) => {
  db.query(
    "DELETE FROM transactions WHERE id = ?",
    [req.params.id],
    (err) => {
      if (err) return res.json({ success: false, message: "Gagal hapus transaksi" });
      res.json({ success: true, message: "Transaksi dihapus" });
    }
  );
});

app.post("/transfer", (req, res) => {
  const { user_id, phone, amount, note } = req.body;

  if (!user_id || !phone || !amount) {
    return res.json({ success: false, message: "Data transfer tidak lengkap" });
  }

  db.query(
    "INSERT INTO transfers (user_id, phone, amount, note) VALUES (?, ?, ?, ?)",
    [user_id, phone, amount, note || ""],
    (err) => {
      if (err) return res.json({ success: false, message: "Gagal transfer" });

      db.query(
        "INSERT INTO transactions (user_id, title, amount, type) VALUES (?, ?, ?, ?)",
        [user_id, "Transfer ke " + phone, amount, "expense"]
      );

      res.json({ success: true, message: "Transfer berhasil" });
    }
  );
});
`;

if (!code.includes('app.post("/transfer"')) {
  code = code.replace("app.listen(process.env.PORT", api + "\napp.listen(process.env.PORT");
  fs.writeFileSync(file, code);
  console.log("API transaksi berhasil ditambahkan");
} else {
  console.log("API transaksi sudah ada");
}
