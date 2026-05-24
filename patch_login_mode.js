const fs = require("fs");
const file = "server.js";
let code = fs.readFileSync(file, "utf8");

const start = code.indexOf('app.post("/login"');
const end = code.indexOf('app.get("/profile', start);

if (start === -1 || end === -1) {
  console.log("Tidak menemukan route login/profile. Cek server.js");
  process.exit();
}

const newLogin = `
app.post("/login", (req, res) => {
  const { access_code, phone } = req.body;

  if (!access_code) {
    return res.json({
      success: false,
      message: "Kode akses wajib diisi",
    });
  }

  let query = "SELECT * FROM users";
  let params = [];

  if (phone && phone.trim() !== "") {
    query = "SELECT * FROM users WHERE phone = ?";
    params = [phone];
  }

  db.query(query, params, async (err, users) => {
    if (err) {
      return res.json({
        success: false,
        message: "Server error",
      });
    }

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
          process.env.JWT_SECRET,
          { expiresIn: "7d" }
        );

        db.query("UPDATE users SET token = ? WHERE id = ?", [token, user.id]);

        return res.json({
          success: true,
          message: "Login berhasil",
          token: token,
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            phone: user.phone,
            pin_hash: user.pin_hash,
          },
        });
      }
    }

    res.json({
      success: false,
      message: "Kode akses salah",
    });
  });
});

`;

code = code.substring(0, start) + newLogin + code.substring(end);
fs.writeFileSync(file, code);
console.log("Route /login berhasil diganti");
