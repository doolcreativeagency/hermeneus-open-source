import bcrypt from "bcryptjs";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { t } from "@/lib/i18n";
import { type SessionData, sessionOptions } from "@/lib/session-config";

const BCRYPT_ROUNDS = 12;

export async function getSession() {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session.userId) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      lastLoginAt: true,
    },
  });

  if (!user || user.status !== "active") {
    return null;
  }

  return user;
}

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireAuth();
  if (!user || user.role !== "admin") {
    return null;
  }
  return user;
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: t.api.unauthorized }, { status: 401 });
}

export function forbiddenResponse() {
  return NextResponse.json({ error: t.api.forbidden }, { status: 403 });
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export async function adminExists() {
  const count = await prisma.user.count({ where: { role: "admin" } });
  return count > 0;
}

export async function setSessionUser(user: {
  id: string;
  email: string;
  name: string;
  role: "admin" | "user";
}) {
  const session = await getSession();
  session.userId = user.id;
  session.email = user.email;
  session.name = user.name;
  session.role = user.role;
  await session.save();
}

export async function destroySession() {
  const session = await getSession();
  session.destroy();
}
