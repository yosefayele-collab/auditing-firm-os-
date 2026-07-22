"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Engagement } from "@/lib/types";
import { Card, Badge, EmptyState } from "@/app/components/ui";

const phaseLabel: Record<string, string> = {
  planning: "Planning",
  fieldwork: "Fieldwork",
  review: "Manager review",
  partner_review: "Partner review",
  completed: "Completed",
};

function riskTone(risk: string) {
  if (risk === "high") return "risk" as const;
  if (risk === "medium") return "pending" as const;
  if (risk === "low") return "verified" as const;
  return "neutral" as const;
}

export default function EngagementsPage() {
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<Engagement[]>("/api/engagements").then((d) => {
      setEngagements(d);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="mb-1 text-2xl" style={{ fontFamily: "var(--font-display)" }}>Engagements</h1>
      <p className="mb-8 text-sm" style={{ color: "var(--text-muted)" }}>
        Every audit engagement and where it stands
      </p>

      {loading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>
      ) : engagements.length === 0 ? (
        <EmptyState message="No engagements yet. Create one from a client's profile." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {engagements.map((eng) => (
            <Link key={eng.id} href={`/engagements/${eng.id}`}>
              <Card>
                <div className="mb-3 flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold">{eng.title}</p>
                    <p className="text-xs" style={{ color: "var(--text-muted)" }}>{eng.client_name}</p>
                  </div>
                  <Badge tone={riskTone(eng.risk_level)} label={`${eng.risk_level} risk`} />
                </div>
                <div className="mb-3 flex items-center justify-between text-xs" style={{ color: "var(--text-faint)", fontFamily: "var(--font-mono)" }}>
                  <span>{phaseLabel[eng.phase] || eng.phase}</span>
                  {eng.deadline && (
                    <span>Due {new Date(eng.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                  )}
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: "var(--surface-raised)" }}>
                  <div className="h-full rounded-full" style={{ width: `${eng.completion_percentage}%`, background: "var(--verified)" }} />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
