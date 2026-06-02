import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
import { getCurrentUser, adminExists } from "@/lib/auth";

export default async function HomePage() {
  const hasAdmin = await adminExists();
  if (!hasAdmin) {
    redirect("/setup");
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (user.role === "admin") {
    redirect("/admin");
  }

  redirect("/translator");
}
