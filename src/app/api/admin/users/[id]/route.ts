import { NextResponse } from "next/server";
import { hashPassword, requireAdmin, forbiddenResponse } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getUserUsageStats } from "@/lib/usage";
import { t } from "@/lib/i18n";
import { updateUserSchema } from "@/lib/validators";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return forbiddenResponse();
  }

  const { id } = await context.params;
  const user = await prisma.user.findUnique({
    where: { id },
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

  if (!user) {
    return NextResponse.json({ error: t.api.userNotFound }, { status: 404 });
  }

  const usage = await getUserUsageStats(user.id);
  return NextResponse.json({ user: { ...user, ...usage } });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin();
  if (!admin) {
    return forbiddenResponse();
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t.api.invalidUserData }, { status: 400 });
  }

  const data: {
    name?: string;
    email?: string;
    role?: "admin" | "user";
    status?: "active" | "disabled";
    passwordHash?: string;
  } = {};

  if (parsed.data.name) data.name = parsed.data.name.trim();
  if (parsed.data.email) data.email = parsed.data.email.toLowerCase().trim();
  if (parsed.data.role) data.role = parsed.data.role;
  if (parsed.data.status) data.status = parsed.data.status;
  if (parsed.data.password) data.passwordHash = await hashPassword(parsed.data.password);

  const user = await prisma.user.update({
    where: { id },
    data,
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

  const usage = await getUserUsageStats(user.id);
  return NextResponse.json({ user: { ...user, ...usage } });
}
