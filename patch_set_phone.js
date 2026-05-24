const fs = require("fs");
const file = "server.js";
let code = fs.readFileSync(file, "utf8");

const api = `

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
      return res.json({ success: false, message: "Nomor HP sudah terdaftar dan tidak bisa diubah" });
    }

    db.query(
      "UPDATE users SET phone = ? WHERE id = ?",
      [phone, user_id],
      (err) => {
        if (err) return res.json({ success: false, message: "Gagal simpan nomor HP" });

        res.json({ success: true, message: "Nomor HP berhasil disimpan" });
      }
    );
  });
});
`;

if (!code.includes('app.post("/set-phone"')) {
  code = code.replace("app.listen(process.env.PORT", api + "\napp.listen(process.env.PORT");
  fs.writeFileSync(file, code);
  console.log("Endpoint set-phone berhasil ditambahkan");
} else {
  console.log("Endpoint set-phone sudah ada");
}
