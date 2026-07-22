"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { DashboardStats } from "@/lib/types";
import { Card } from "@/app/components/ui";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DashboardStats>("/api/dashboard/stats")
      .then(setStats)
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return <p className="text-sm" style={{ color: "var(--risk)" }}>Couldn&apos;t load dashboard: {error}</p>;
  }
  if (!stats) {
    return <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>;
  }

  const cards = stats.firmWide
    ? [
        { label: "Active engagements", value: stats.activeEngagements, tone: "info" },
        { label: "Pending reviews", value: stats.pendingReviews, tone: "pending" },
        { label: "High-risk findings", value: stats.highRiskFindings, tone: "risk" },
        { label: "Overdue document requests", value: stats.overdueRequests, tone: "risk" },
      ]
    : [
        { label: "My open tasks", value: stats.openTasks, tone: "info" },
        { label: "Overdue tasks", value: stats.overdueTasks, tone: "risk" },
        { label: "Pending reviews", value: stats.pendingReviews, tone: "pending" },
        { label: "Active engagements", value: stats.activeEngagements, tone: "info" },
      ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>
          {stats.firmWide ? "Firm overview" : "Your work"}
        </h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
          {stats.firmWide
            ? "Everything happening across the firm right now"
            : "What needs your attention today"}
        </p>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label}>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>{c.label}</p>
            <p
              className="mt-2 text-3xl"
              style={{ fontFamily: "var(--font-display)", color: `var(--${c.tone})` }}
            >
              {c.value}
            </p>
          </Card>
        ))}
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
