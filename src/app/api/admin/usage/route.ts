import { NextResponse } from "next/server";
import { requireAdmin, forbiddenResponse } from "@/lib/auth";
import { getAdminUsageOverview } from "@/lib/usage";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return forbiddenResponse();
  }

  const usage = await getAdminUsageOverview();
  return NextResponse.json(usage);
}
