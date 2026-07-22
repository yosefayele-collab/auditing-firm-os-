"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { DocumentRequest } from "@/lib/types";
import { Card, Badge, EmptyState } from "@/app/components/ui";

export default function DocumentsPage() {
  const [requests, setRequests] = useState<DocumentRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<DocumentRequest[]>("/api/document-requests").then((d) => {
      setRequests(d);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="mb-1 text-2xl" style={{ fontFamily: "var(--font-display)" }}>Document requests</h1>
      <p className="mb-8 text-sm" style={{ color: "var(--text-muted)" }}>
        What&apos;s been requested from clients and what&apos;s still outstanding
      </p>

      {loading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>
      ) : requests.length === 0 ? (
        <EmptyState message="No document requests yet. Create them from an engagement." />
      ) : (
        <div className="flex flex-col gap-2">
          {requests.map((r) => (
            <Card key={r.id} className="flex items-center justify-between !py-3">
              <div>
                <p className="text-sm font-medium">{r.title}</p>
                {r.due_date && (
                  <p className="text-xs" style={{ color: "var(--text-faint)", fontFamily: "var(--font-mono)" }}>
                    Due {new Date(r.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · {r.file_count} file(s)
                  </p>
                )}
              </div>
              <Badge
                tone={r.is_overdue ? "risk" : r.status === "received" || r.status === "approved" ? "verified" : "pending"}
                label={r.is_overdue ? "overdue" : r.status}
                showTick
              />
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
