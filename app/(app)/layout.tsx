"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { api, apiLogout } from "@/lib/api";
import type { User, Notification } from "@/lib/types";
import { ThemeToggle } from "@/app/components/ThemeToggle";
import { Tick } from "@/app/components/Tick";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/engagements", label: "Engagements" },
  { href: "/clients", label: "Clients" },
  { href: "/workpapers", label: "Workpapers" },
  { href: "/findings", label: "Findings" },
  { href: "/tasks", label: "Tasks" },
  { href: "/documents", label: "Documents" },
  { href: "/reports", label: "Reports" },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    const demoUser = sessionStorage.getItem("demoUser");
    if (!token || !demoUser) {
      router.replace("/login");
      return;
    }
    api
      .get<User>("/api/users/me")
      .then((u) => {
        setUser(u);
        setLoading(false);
      })
      .catch(() => router.replace("/login"));

    api
      .get<Notification[]>("/api/notifications?unreadOnly=true")
      .then((n) => setUnread(n.length))
      .catch(() => {});
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: "var(--bg)" }}>
        <span className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</span>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen" style={{ background: "var(--bg)" }}>
      <aside
        className="flex w-56 flex-shrink-0 flex-col border-r px-4 py-6"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="mb-8 flex items-center gap-2 px-2">
          <span className="tick h-4 w-4" style={{ color: "var(--verified)" }}>
            <Tick />
          </span>
          <span className="text-sm font-semibold" style={{ fontFamily: "var(--font-display)" }}>
            Audit OS
          </span>
        </div>

        <nav className="flex flex-col gap-1 text-sm">
          {NAV.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 transition-colors"
                style={{
                  background: active ? "var(--surface-raised)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-muted)",
                }}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-3 px-2">
          <Link
            href="/notifications"
            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors"
            style={{ color: "var(--text-muted)" }}
          >
            <span>Notifications</span>
            {unread > 0 && (
              <span
                className="rounded-full px-1.5 py-0.5 text-xs"
                style={{ background: "var(--risk-bg)", color: "var(--risk)" }}
              >
                {unread}
              </span>
            )}
          </Link>

          {user && (
            <div className="rounded-lg px-3 py-2" style={{ background: "var(--surface)" }}>
              <p className="truncate text-xs font-medium" style={{ color: "var(--text-primary)" }}>
                {user.full_name}
              </p>
              <p className="text-xs" style={{ color: "var(--text-faint)" }}>
                {user.role.replace(/_/g, " ")}
              </p>
            </div>
          )}

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={apiLogout}
              className="rounded-lg border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: "var(--border)", color: "var(--text-muted)" }}
            >
              Switch role
            </button>
          </div>
        </div>
      </aside>

      <div className="flex flex-1 flex-col overflow-x-hidden">
        <div
          className="flex items-center justify-center gap-2 border-b py-1.5 text-xs"
          style={{ background: "var(--pending-bg)", color: "var(--pending)", borderColor: "var(--border)" }}
        >
          <span>Interactive demo · sample data · resets on refresh</span>
        </div>
        <main className="px-8 py-8">{children}</main>
      </div>
    </div>
  );
}
