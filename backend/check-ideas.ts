import "dotenv/config";
import { PrismaClient } from "./src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const ideas = await prisma.idea.findMany({
    select: {
      id: true,
      title: true,
      status: true,
      userId: true,
    },
  });

  console.log("LISTE DES IDEES :", ideas);
  console.log("NOMBRE TOTAL :", ideas.length);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
