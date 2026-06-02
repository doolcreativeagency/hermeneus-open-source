import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LogoutButton } from "@/components/logout-button";
import { t } from "@/lib/i18n";

const links = [
  { href: "/admin", label: t.admin.nav.overview },
  { href: "/admin/users", label: t.admin.nav.users },
  { href: "/admin/settings", label: t.admin.nav.settings },
  { href: "/admin/usage", label: t.admin.nav.usage },
  { href: "/translator", label: t.admin.nav.testTranslator },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    redirect("/translator");
  }

  return (
    <div className="safe-area min-h-full bg-background">
      <header className="border-b border-border/80">
        <div className="mx-auto flex max-w-5xl flex-col gap-5 px-5 py-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
              {t.brandAdmin}
            </p>
            <p className="mt-1 text-sm text-muted">
              {t.admin.signedInAs} {user.name}
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-2">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-full px-3 py-1.5 text-sm text-muted transition hover:bg-accent-soft hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10">{children}</main>
    </div>
  );
}
