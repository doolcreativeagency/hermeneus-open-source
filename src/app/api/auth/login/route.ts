import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { setSessionUser, verifyPassword } from "@/lib/auth";
import { consumeLoginLimit } from "@/lib/rate-limit";
import { t } from "@/lib/i18n";
import { loginSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const allowed = await consumeLoginLimit(ip);
  if (!allowed) {
    return NextResponse.json({ error: t.api.tooManyLoginAttempts }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t.api.invalidCredentials }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
  });

  if (!user || user.status !== "active") {
    return NextResponse.json({ error: t.api.invalidCredentials }, { status: 401 });
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: t.api.invalidCredentials }, { status: 401 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await setSessionUser({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
}
