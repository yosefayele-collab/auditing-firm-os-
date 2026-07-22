"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Workpaper } from "@/lib/types";
import { Card, Badge, EmptyState, toneForWorkpaper } from "@/app/components/ui";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Awaiting review" },
  { key: "approved", label: "Approved" },
];

export default function WorkpapersPage() {
  const [workpapers, setWorkpapers] = useState<Workpaper[]>([]);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Workpaper[]>("/api/workpapers").then((d) => {
      setWorkpapers(d);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const pendingStatuses = ["submitted", "in_review", "reviewed", "needs_changes"];
  const filtered = workpapers.filter((wp) => {
    if (filter === "all") return true;
    if (filter === "pending") return pendingStatuses.includes(wp.status);
    if (filter === "approved") return wp.status === "approved";
    return true;
  });

  return (
    <div>
      <h1 className="mb-1 text-2xl" style={{ fontFamily: "var(--font-display)" }}>Workpapers</h1>
      <p className="mb-6 text-sm" style={{ color: "var(--text-muted)" }}>
        Everything in the review pipeline across all engagements
      </p>

      <div className="mb-6 flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
            style={{
              background: filter === f.key ? "var(--surface-raised)" : "transparent",
              color: filter === f.key ? "var(--text-primary)" : "var(--text-muted)",
              border: "1px solid var(--border)",
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>
      ) : filtered.length === 0 ? (
        <EmptyState message="Nothing here right now." />
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((wp) => (
            <Link key={wp.id} href={`/workpapers/${wp.id}`}>
              <Card className="flex items-center justify-between !py-3">
                <div>
                  <p className="text-sm font-medium">{wp.title}</p>
                  <p className="text-xs" style={{ color: "var(--text-faint)" }}>
                    {wp.section_name || "Unfiled"} · prepared by {wp.prepared_by_name || "—"}
                  </p>
                </div>
                <Badge tone={toneForWorkpaper(wp.status)} label={wp.status} showTick />
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
