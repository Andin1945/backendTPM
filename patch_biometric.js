const fs = require("fs");
const file = "server.js";
let code = fs.readFileSync(file, "utf8");

const route = `

app.post("/set-biometric", (req, res) => {
  const { user_id, enabled } = req.body;

  if (!user_id) {
    return res.json({ success: false, message: "User ID wajib ada" });
  }

  db.query(
    "UPDATE users SET biometric_enabled = ? WHERE id = ?",
    [enabled ? 1 : 0, user_id],
    (err) => {
      if (err) return res.json({ success: false, message: "Gagal update biometric" });
      res.json({ success: true, message: "Status biometric berhasil diupdate" });
    }
  );
});
`;

if (!code.includes('app.post("/set-biometric"')) {
  code = code.replace("app.listen(process.env.PORT", route + "\napp.listen(process.env.PORT");
  fs.writeFileSync(file, code);
  console.log("Endpoint biometric berhasil ditambahkan");
} else {
  console.log("Endpoint biometric sudah ada");
}
