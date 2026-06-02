import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { t } from "@/lib/i18n";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: t.api.unauthorized }, { status: 401 });
  }

  return NextResponse.json({ user });
}
