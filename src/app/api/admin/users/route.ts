import { NextResponse } from "next/server";
import { requireAdmin, forbiddenResponse } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserUsageStats } from "@/lib/usage";
import { t } from "@/lib/i18n";
import { createUserSchema } from "@/lib/validators";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return forbiddenResponse();
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      lastLoginAt: true,
    },
  });

  const enriched = await Promise.all(
    users.map(async (user) => {
      const usage = await getUserUsageStats(user.id);
      return { ...user, ...usage };
    }),
  );

  return NextResponse.json({ users: enriched });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return forbiddenResponse();
  }

  const body = await request.json().catch(() => null);
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t.api.invalidUserData }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });
  if (existing) {
    return NextResponse.json({ error: t.api.emailInUse }, { status: 409 });
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email: parsed.data.email.toLowerCase().trim(),
      passwordHash,
      role: parsed.data.role,
      status: "active",
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
      lastLoginAt: true,
    },
  });

  return NextResponse.json({ user });
}
