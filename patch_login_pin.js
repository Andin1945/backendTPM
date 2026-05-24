const fs = require("fs");
const file = "server.js";
let code = fs.readFileSync(file, "utf8");

code = code.replace(
`user: {
          id: user.id,
          username: user.username,
          email: user.email,
        },`,
`user: {
          id: user.id,
          username: user.username,
          email: user.email,
          pin_hash: user.pin_hash,
        },`
);

fs.writeFileSync(file, code);
console.log("Login response sudah ditambahkan pin_hash");
