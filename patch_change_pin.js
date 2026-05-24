const fs = require("fs");
const file = "server.js";
let code = fs.readFileSync(file, "utf8");

const route = `

app.post("/change-pin", async (req, res) => {
  const { user_id, old_pin, new_pin } = req.body;

  if (!user_id || !old_pin || !new_pin || new_pin.length !== 6) {
    return res.json({
      success: false,
      message: "Data PIN tidak valid",
    });
  }

  db.query(
    "SELECT pin_hash FROM users WHERE id = ?",
    [user_id],
    async (err, result) => {
      if (err || result.length === 0) {
        return res.json({
          success: false,
          message: "User tidak ditemukan",
        });
      }

      if (!result[0].pin_hash) {
        return res.json({
          success: false,
          message: "PIN belum dibuat",
        });
      }

      const valid = await bcrypt.compare(old_pin, result[0].pin_hash);

      if (!valid) {
        return res.json({
          success: false,
          message: "PIN lama salah",
        });
      }

      const newHash = await bcrypt.hash(new_pin, 10);

      db.query(
        "UPDATE users SET pin_hash = ? WHERE id = ?",
        [newHash, user_id],
        (err) => {
          if (err) {
            return res.json({
              success: false,
              message: "Gagal ganti PIN",
            });
          }

          res.json({
            success: true,
            message: "PIN berhasil diganti",
          });
        }
      );
    }
  );
});
`;

if (!code.includes('app.post("/change-pin"')) {
  code = code.replace("app.listen(process.env.PORT", route + "\napp.listen(process.env.PORT");
  fs.writeFileSync(file, code);
  console.log("Endpoint change-pin berhasil ditambahkan");
} else {
  console.log("Endpoint change-pin sudah ada");
}
