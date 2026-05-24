const fs = require("fs");
const file = "server.js";
let code = fs.readFileSync(file, "utf8");

const routes = `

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
`;

if (!code.includes('app.post("/transactions"')) {
  code = code.replace("const PORT = 3000;", routes + "\nconst PORT = 3000;");
  fs.writeFileSync(file, code);
  console.log("Route transaksi berhasil ditambahkan");
} else {
  console.log("Route transaksi sudah ada");
}
