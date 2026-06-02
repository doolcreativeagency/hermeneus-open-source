import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import pg from "pg";

const name = process.env.ADMIN_NAME ?? "Admin";
const email = process.env.ADMIN_EMAIL ?? "admin@hermeneus.dool.uk";
const password = process.env.ADMIN_PASSWORD;

if (!password) {
  console.error("ADMIN_PASSWORD is required");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const passwordHash = await bcrypt.hash(password, 12);

const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

if (existing) {
  await prisma.user.update({
    where: { id: existing.id },
    data: {
      name,
      passwordHash,
      role: "admin",
      status: "active",
      lastLoginAt: new Date(),
    },
  });
  console.log(`UPDATED_ADMIN:${email}`);
} else {
  await prisma.user.create({
    data: {
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: "admin",
      status: "active",
      lastLoginAt: new Date(),
    },
  });
  console.log(`CREATED_ADMIN:${email}`);
}

await prisma.$disconnect();
await pool.end();
