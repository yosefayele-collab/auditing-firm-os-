"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { permsFor } from "@/lib/permissions";
import type { DashboardStats, User } from "@/lib/types";
import { Card } from "@/app/components/ui";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats & { role?: string } | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<DashboardStats & { role: string }>("/api/dashboard/stats"),
      api.get<User>("/api/users/me"),
    ])
      .then(([s, u]) => { setStats(s); setUser(u); })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="text-sm" style={{ color: "var(--risk)" }}>Couldn&apos;t load dashboard: {error}</p>;
  if (!stats || !user) return <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>;

  const perms = permsFor(user.role);

  // Each role gets a different set of headline numbers and a different framing.
  const config: Record<string, { heading: string; sub: string; cards: { label: string; value: number; tone: string; href: string }[] }> = {
    partner: {
      heading: "Firm overview",
      sub: "Everything across the firm — and what's waiting on your sign-off",
      cards: [
        { label: "Awaiting your approval", value: stats.pendingReviews, tone: "pending", href: "/workpapers" },
        { label: "Active engagements", value: stats.activeEngagements, tone: "info", href: "/engagements" },
        { label: "High-risk findings", value: stats.highRiskFindings, tone: "risk", href: "/findings" },
        { label: "Overdue documents", value: stats.overdueRequests, tone: "risk", href: "/documents" },
      ],
    },
    manager: {
      heading: "Team overview",
      sub: "What your team is working on and what needs reviewing",
      cards: [
        { label: "Waiting for your review", value: stats.pendingReviews, tone: "pending", href: "/workpapers" },
        { label: "Active engagements", value: stats.activeEngagements, tone: "info", href: "/engagements" },
        { label: "Open findings", value: stats.highRiskFindings, tone: "risk", href: "/findings" },
        { label: "Overdue documents", value: stats.overdueRequests, tone: "risk", href: "/documents" },
      ],
    },
    senior_auditor: {
      heading: `Your work, ${user.full_name.split(" ")[0]}`,
      sub: "Your engagements and what's been sent back to you",
      cards: [
        { label: "Your open tasks", value: stats.openTasks, tone: "info", href: "/tasks" },
        { label: "Overdue tasks", value: stats.overdueTasks, tone: "risk", href: "/tasks" },
        { label: "Sent back to you", value: stats.pendingReviews, tone: "pending", href: "/workpapers" },
        { label: "Your engagements", value: stats.activeEngagements, tone: "info", href: "/engagements" },
      ],
    },
    auditor: {
      heading: `Your work, ${user.full_name.split(" ")[0]}`,
      sub: "Tasks assigned to you and workpapers you're preparing",
      cards: [
        { label: "Your open tasks", value: stats.openTasks, tone: "info", href: "/tasks" },
        { label: "Overdue tasks", value: stats.overdueTasks, tone: "risk", href: "/tasks" },
        { label: "Sent back to you", value: stats.pendingReviews, tone: "pending", href: "/workpapers" },
        { label: "Your engagements", value: stats.activeEngagements, tone: "info", href: "/engagements" },
      ],
    },
  };

  const c = config[user.role] || config.auditor;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>{c.heading}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>{c.sub}</p>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {c.cards.map((card) => (
          <Link key={card.label} href={card.href}>
            <Card className="transition-colors hover:border-[var(--verified)]">
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>{card.label}</p>
              <p className="mt-2 text-3xl" style={{ fontFamily: "var(--font-display)", color: `var(--${card.tone})` }}>
                {card.value}
              </p>
            </Card>
          </Link>
        ))}
      </div>

      <div
        className="mb-8 rounded-xl border p-4"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <p className="text-xs font-semibold" style={{ color: "var(--verified)" }}>
          You&apos;re signed in as {perms.label}
        </p>
        <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>{perms.summary}</p>
      </div>

      <h2 className="mb-3 text-sm font-semibold" style={{ color: "var(--text-muted)" }}>
        Upcoming deadlines (next 14 days)
      </h2>
      {stats.upcomingDeadlines.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--text-faint)" }}>Nothing due in the next two weeks.</p>
      ) : (
        <div className="flex flex-col gap-2">
          {stats.upcomingDeadlines.map((d) => (
            <Link key={d.id} href={`/engagements/${d.id}`}>
              <Card className="flex items-center justify-between !py-3">
                <div>
                  <p className="text-sm font-medium">{d.title}</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>{d.client_name}</p>
                </div>
                <span className="text-xs" style={{ color: "var(--pending)", fontFamily: "var(--font-mono)" }}>
                  {new Date(d.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </span>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
