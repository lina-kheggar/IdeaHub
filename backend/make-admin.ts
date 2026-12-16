import 'dotenv/config';
import { PrismaClient } from './src/generated/prisma/client.js';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const user = await prisma.user.update({
    where: { email: 'lina@test.com' },
    data: { role: 'ADMIN' },
  });

  console.log('Compte administrateur créé !');
  console.log('Email :', user.email);
  console.log('Rôle :', user.role);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());