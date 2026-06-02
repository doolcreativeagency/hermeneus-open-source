"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { t } from "@/lib/i18n";

export function LogoutButton({ className = "" }: { className?: string }) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <Button variant="ghost" className={className} onClick={handleLogout}>
      {t.auth.signOut}
    </Button>
  );
}
