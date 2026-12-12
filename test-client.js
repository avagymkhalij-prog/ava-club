const { PrismaClient } = require("@prisma/client");
const { PrismaLibSql } = require("@prisma/adapter-libsql");
const adapter = new PrismaLibSql({ url: "file:./prisma/dev.db" });
const p = new PrismaClient({ adapter });
p.user
  .count()
  .then((c) => {
    console.log("users:", c);
    return p.$disconnect();
  })
  .catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
