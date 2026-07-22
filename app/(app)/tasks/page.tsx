"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Task } from "@/lib/types";
import { Card, Badge, Button, EmptyState, Select } from "@/app/components/ui";

const STATUSES = [
  { key: "not_started", label: "Not started" },
  { key: "in_progress", label: "In progress" },
  { key: "waiting_for_client", label: "Waiting for client" },
  { key: "waiting_for_review", label: "Waiting for review" },
  { key: "needs_changes", label: "Needs changes" },
  { key: "completed", label: "Completed" },
];

function priorityTone(p: string) {
  if (p === "urgent" || p === "high") return "risk" as const;
  if (p === "medium") return "pending" as const;
  return "neutral" as const;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [mineOnly, setMineOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    const d = await api.get<Task[]>(`/api/tasks${mineOnly ? "?mine=true" : ""}`);
    setTasks(d);
    setLoading(false);
  }
  useEffect(() => { setLoading(true); load().catch(() => setLoading(false)); }, [mineOnly]);

  async function updateStatus(id: string, status: string) {
    await api.patch(`/api/tasks/${id}/status`, { status });
    await load();
  }

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>Tasks</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>Work assigned across engagements</p>
        </div>
        <button
          onClick={() => setMineOnly(!mineOnly)}
          className="rounded-lg px-3 py-1.5 text-xs font-medium"
          style={{
            background: mineOnly ? "var(--surface-raised)" : "transparent",
            color: mineOnly ? "var(--text-primary)" : "var(--text-muted)",
            border: "1px solid var(--border)",
          }}
        >
          {mineOnly ? "Showing my tasks" : "Show only mine"}
        </button>
      </div>

      {loading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>
      ) : tasks.length === 0 ? (
        <EmptyState message="No tasks to show." />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {STATUSES.filter((s) => tasks.some((t) => t.status === s.key)).map((col) => (
            <div key={col.key}>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-faint)" }}>
                {col.label}
              </h2>
              <div className="flex flex-col gap-2">
                {tasks.filter((t) => t.status === col.key).map((t) => (
                  <Card key={t.id} className="!p-4">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">{t.title}</p>
                      <Badge tone={priorityTone(t.priority)} label={t.priority} />
                    </div>
                    {t.engagement_title && (
                      <p className="text-xs" style={{ color: "var(--text-faint)" }}>{t.engagement_title}</p>
                    )}
                    {t.assigned_to_name && (
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>→ {t.assigned_to_name}</p>
                    )}
                    {t.due_date && (
                      <p className="mt-1 text-xs" style={{ color: "var(--text-faint)", fontFamily: "var(--font-mono)" }}>
                        Due {new Date(t.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      </p>
                    )}
                    <div className="mt-3">
                      <Select value={t.status} onChange={(e) => updateStatus(t.id, e.target.value)}>
                        {STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                      </Select>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
