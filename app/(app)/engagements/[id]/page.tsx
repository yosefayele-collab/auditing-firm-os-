"use client";
import { useEffect, useState, use } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Workpaper, Finding, Task, DocumentRequest } from "@/lib/types";
import { Card, Badge, Button, EmptyState, Field, TextInput, toneForWorkpaper, toneForSeverity, toneForTask } from "@/app/components/ui";

interface EngagementDetail {
  id: string;
  title: string;
  client_name: string;
  phase: string;
  risk_level: string;
  deadline: string | null;
  completion_percentage: number;
  team: { id: string; full_name: string; role: string; role_on_engagement: string | null }[];
}

export default function EngagementDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [eng, setEng] = useState<EngagementDetail | null>(null);
  const [workpapers, setWorkpapers] = useState<Workpaper[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [docs, setDocs] = useState<DocumentRequest[]>([]);
  const [newWpTitle, setNewWpTitle] = useState("");
  const [creating, setCreating] = useState(false);

  async function loadAll() {
    const [e, w, f, t, d] = await Promise.all([
      api.get<EngagementDetail>(`/api/engagements/${id}`),
      api.get<Workpaper[]>(`/api/workpapers?engagementId=${id}`),
      api.get<Finding[]>(`/api/findings?engagementId=${id}`),
      api.get<Task[]>(`/api/tasks?engagementId=${id}`),
      api.get<DocumentRequest[]>(`/api/document-requests?engagementId=${id}`),
    ]);
    setEng(e); setWorkpapers(w); setFindings(f); setTasks(t); setDocs(d);
  }

  useEffect(() => { loadAll().catch(() => {}); }, [id]);

  async function createWorkpaper() {
    if (!newWpTitle.trim()) return;
    setCreating(true);
    try {
      await api.post("/api/workpapers", { engagementId: id, title: newWpTitle.trim() });
      setNewWpTitle("");
      await loadAll();
    } finally {
      setCreating(false);
    }
  }

  if (!eng) return <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>;

  return (
    <div>
      <Link href="/engagements" className="text-xs" style={{ color: "var(--text-muted)" }}>← Engagements</Link>
      <div className="mb-6 mt-2 flex items-start justify-between">
        <div>
          <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>{eng.title}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>{eng.client_name}</p>
        </div>
        <div className="text-right">
          <Badge tone={eng.risk_level === "high" ? "risk" : eng.risk_level === "medium" ? "pending" : "verified"} label={`${eng.risk_level} risk`} />
          {eng.deadline && (
            <p className="mt-2 text-xs" style={{ color: "var(--text-faint)", fontFamily: "var(--font-mono)" }}>
              Due {new Date(eng.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            </p>
          )}
        </div>
      </div>

      {/* Workpapers - the core */}
      <section className="mb-8">
        <h2 className="mb-3 text-sm font-semibold" style={{ color: "var(--text-muted)" }}>Workpapers</h2>
        <Card className="mb-4">
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <Field label="New workpaper title">
                <TextInput
                  value={newWpTitle}
                  onChange={(e) => setNewWpTitle(e.target.value)}
                  placeholder="e.g. Cash — bank confirmations"
                />
              </Field>
            </div>
            <Button onClick={createWorkpaper} disabled={creating || !newWpTitle.trim()}>
              {creating ? "Adding…" : "Add workpaper"}
            </Button>
          </div>
        </Card>

        {workpapers.length === 0 ? (
          <EmptyState message="No workpapers yet. Add the first one above." />
        ) : (
          <div className="flex flex-col gap-2">
            {workpapers.map((wp) => (
              <Link key={wp.id} href={`/workpapers/${wp.id}`}>
                <Card className="flex items-center justify-between !py-3">
                  <div>
                    <p className="text-sm font-medium">{wp.title}</p>
                    <p className="text-xs" style={{ color: "var(--text-faint)" }}>
                      Prepared by {wp.prepared_by_name || "—"}
                    </p>
                  </div>
                  <Badge tone={toneForWorkpaper(wp.status)} label={wp.status} showTick />
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Findings */}
      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>Findings</h2>
          <Link href="/findings" className="text-xs" style={{ color: "var(--verified)" }}>Manage →</Link>
        </div>
        {findings.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text-faint)" }}>No findings recorded.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {findings.map((f) => (
              <Card key={f.id} className="flex items-center justify-between !py-3">
                <p className="text-sm">{f.title}</p>
                <Badge tone={toneForSeverity(f.severity)} label={f.severity} />
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Tasks + Document requests side by side */}
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <section>
          <h2 className="mb-3 text-sm font-semibold" style={{ color: "var(--text-muted)" }}>Tasks</h2>
          {tasks.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--text-faint)" }}>No tasks.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {tasks.map((t) => (
                <Card key={t.id} className="flex items-center justify-between !py-3">
                  <p className="text-sm">{t.title}</p>
                  <Badge tone={toneForTask(t.status)} label={t.status} />
                </Card>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold" style={{ color: "var(--text-muted)" }}>Document requests</h2>
          {docs.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--text-faint)" }}>No requests.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {docs.map((d) => (
                <Card key={d.id} className="flex items-center justify-between !py-3">
                  <p className="text-sm">{d.title}</p>
                  <Badge tone={d.is_overdue ? "risk" : d.status === "received" ? "verified" : "pending"} label={d.is_overdue ? "overdue" : d.status} />
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
