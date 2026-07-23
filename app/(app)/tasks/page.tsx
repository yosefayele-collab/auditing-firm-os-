"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { permsFor } from "@/lib/permissions";
import type { Task, Engagement, AssignableUser, User } from "@/lib/types";
import { Card, Badge, Button, EmptyState, Field, TextInput, Select } from "@/app/components/ui";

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
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [people, setPeople] = useState<AssignableUser[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ engagementId: "", title: "", priority: "medium", dueDate: "", assignedToName: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [t, e, p, u] = await Promise.all([
      api.get<Task[]>("/api/tasks"),
      api.get<Engagement[]>("/api/engagements"),
      api.get<AssignableUser[]>("/api/users/assignable"),
      api.get<User>("/api/users/me"),
    ]);
    setTasks(t); setEngagements(e); setPeople(p); setUser(u); setLoading(false);
  }
  useEffect(() => { load().catch(() => setLoading(false)); }, []);

  const perms = user ? permsFor(user.role) : null;

  async function create() {
    if (!form.title.trim()) return;
    setBusy(true); setError(null);
    try {
      await api.post("/api/tasks", form);
      setForm({ engagementId: "", title: "", priority: "medium", dueDate: "", assignedToName: "" });
      setShowForm(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally { setBusy(false); }
  }

  async function updateStatus(id: string, status: string) {
    await api.patch(`/api/tasks/${id}/status`, { status });
    await load();
  }

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>Tasks</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            {perms?.firmWideView ? "Work assigned across all engagements" : "Work assigned to you"}
          </p>
        </div>
        {perms?.canCreateTask && (
          <Button onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "Assign task"}</Button>
        )}
      </div>

      {showForm && (
        <Card className="mb-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Task">
              <TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Test revenue cut-off" />
            </Field>
            <Field label="Assign to">
              <Select value={form.assignedToName} onChange={(e) => setForm({ ...form, assignedToName: e.target.value })}>
                <option value="">Unassigned</option>
                {people.map((p) => <option key={p.id} value={p.full_name}>{p.full_name}</option>)}
              </Select>
            </Field>
            <Field label="Engagement">
              <Select value={form.engagementId} onChange={(e) => setForm({ ...form, engagementId: e.target.value })}>
                <option value="">None</option>
                {engagements.map((e) => <option key={e.id} value={e.id}>{e.client_name} — {e.title}</option>)}
              </Select>
            </Field>
            <Field label="Priority">
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option><option value="medium">Medium</option>
                <option value="high">High</option><option value="urgent">Urgent</option>
              </Select>
            </Field>
            <Field label="Due date">
              <TextInput type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </Field>
          </div>
          {error && <p className="mt-3 text-xs" style={{ color: "var(--risk)" }}>{error}</p>}
          <div className="mt-4">
            <Button onClick={create} disabled={busy || !form.title.trim()}>{busy ? "Assigning…" : "Assign task"}</Button>
          </div>
        </Card>
      )}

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
                    {t.engagement_title && <p className="text-xs" style={{ color: "var(--text-faint)" }}>{t.engagement_title}</p>}
                    {t.assigned_to_name && <p className="text-xs" style={{ color: "var(--text-muted)" }}>→ {t.assigned_to_name}</p>}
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
