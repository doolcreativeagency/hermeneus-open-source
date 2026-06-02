import { NextResponse } from "next/server";
import { adminExists, hashPassword, setSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getOrCreateSettings } from "@/lib/settings";
import { t } from "@/lib/i18n";
import { setupSchema } from "@/lib/validators";

export async function GET() {
  const exists = await adminExists();
  return NextResponse.json({ setupRequired: !exists });
}

export async function POST(request: Request) {
  if (await adminExists()) {
    return NextResponse.json({ error: t.api.setupCompleted }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: t.api.invalidSetupData }, { status: 400 });
  }

  const passwordHash = await hashPassword(parsed.data.password);

  const admin = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email: parsed.data.email.toLowerCase().trim(),
      passwordHash,
      role: "admin",
      status: "active",
      lastLoginAt: new Date(),
    },
  });

  await getOrCreateSettings();

  await setSessionUser({
    id: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role,
  });

  return NextResponse.json({ ok: true });
}
