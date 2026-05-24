const fs = require("fs");
let file = "server.js";
let code = fs.readFileSync(file, "utf8");

const api = `

app.post("/set-pin", async (req, res) => {
  const { user_id, pin } = req.body;

  if (!user_id || !pin || pin.length !== 6) {
    return res.json({ success: false, message: "PIN harus 6 digit" });
  }

  const pinHash = await bcrypt.hash(pin, 10);

  db.query(
    "UPDATE users SET pin_hash = ? WHERE id = ?",
    [pinHash, user_id],
    (err) => {
      if (err) return res.json({ success: false, message: "Gagal simpan PIN" });
      res.json({ success: true, message: "PIN berhasil dibuat" });
    }
  );
});
`;

if (!code.includes('app.post("/set-pin"')) {
  code = code.replace("app.post(\"/transfer\"", api + "\napp.post(\"/transfer\"");
}

code = code.replace(
`app.post("/transfer", (req, res) => {
  const { user_id, phone, amount, note } = req.body;`,
`app.post("/transfer", (req, res) => {
  const { user_id, phone, amount, note, pin } = req.body;`
);

code = code.replace(
`if (!user_id || !phone || !amount) {
    return res.json({ success: false, message: "Data transfer tidak lengkap" });
  }`,
`if (!user_id || !phone || !amount || !pin) {
    return res.json({ success: false, message: "Data transfer tidak lengkap" });
  }

  db.query("SELECT pin_hash FROM users WHERE id = ?", [user_id], async (err, users) => {
    if (err || users.length === 0) {
      return res.json({ success: false, message: "User tidak ditemukan" });
    }

    if (!users[0].pin_hash) {
      return res.json({ success: false, message: "PIN belum dibuat" });
    }

    const validPin = await bcrypt.compare(pin, users[0].pin_hash);

    if (!validPin) {
      return res.json({ success: false, message: "PIN salah" });
    }`
);

code = code.replace(
`res.json({ success: true, message: "Transfer berhasil" });
    }
  );
});`,
`res.json({ success: true, message: "Transfer berhasil" });
    }
  );
  });
});`
);

fs.writeFileSync(file, code);
console.log("PIN API berhasil dipasang");
