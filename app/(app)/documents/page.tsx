"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { permsFor } from "@/lib/permissions";
import type { DocumentRequest, Engagement, User } from "@/lib/types";
import { Card, Badge, Button, EmptyState, Field, TextInput } from "@/app/components/ui";

export default function DocumentsPage() {
  const [requests, setRequests] = useState<DocumentRequest[]>([]);
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ engagementId: "", title: "", dueDate: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [d, e, u] = await Promise.all([
      api.get<DocumentRequest[]>("/api/document-requests"),
      api.get<Engagement[]>("/api/engagements"),
      api.get<User>("/api/users/me"),
    ]);
    setRequests(d); setEngagements(e); setUser(u); setLoading(false);
  }
  useEffect(() => { load().catch(() => setLoading(false)); }, []);

  const perms = user ? permsFor(user.role) : null;

  async function create() {
    if (!form.engagementId || !form.title.trim()) return;
    setBusy(true); setError(null);
    try {
      await api.post("/api/document-requests", form);
      setForm({ engagementId: "", title: "", dueDate: "" });
      setShowForm(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally { setBusy(false); }
  }

  async function markReceived(id: string) {
    await api.post(`/api/document-requests/${id}/files`, {});
    await load();
  }

  return (
    <div>
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>Document requests</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            What&apos;s been requested from clients and what&apos;s still outstanding
          </p>
        </div>
        {perms?.canCreateDocRequest && (
          <Button onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "New request"}</Button>
        )}
      </div>

      {showForm && (
        <Card className="mb-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Engagement">
              <select
                value={form.engagementId}
                onChange={(e) => setForm({ ...form, engagementId: e.target.value })}
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none"
                style={{ background: "var(--surface-raised)", borderColor: "var(--border)", color: "var(--text-primary)" }}
              >
                <option value="">Select…</option>
                {engagements.map((e) => <option key={e.id} value={e.id}>{e.client_name} — {e.title}</option>)}
              </select>
            </Field>
            <Field label="Document requested">
              <TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Bank statements — Q1" />
            </Field>
            <Field label="Due date">
              <TextInput type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </Field>
          </div>
          {error && <p className="mt-3 text-xs" style={{ color: "var(--risk)" }}>{error}</p>}
          <div className="mt-4">
            <Button onClick={create} disabled={busy || !form.engagementId || !form.title.trim()}>
              {busy ? "Creating…" : "Create request"}
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>
      ) : requests.length === 0 ? (
        <EmptyState message="No document requests yet." />
      ) : (
        <div className="flex flex-col gap-2">
          {requests.map((r) => (
            <Card key={r.id} className="flex items-center justify-between !py-3">
              <div>
                <p className="text-sm font-medium">{r.title}</p>
                <p className="text-xs" style={{ color: "var(--text-faint)", fontFamily: "var(--font-mono)" }}>
                  {r.due_date ? `Due ${new Date(r.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} · ` : ""}
                  {r.file_count} file(s)
                </p>
              </div>
              <div className="flex items-center gap-3">
                {r.status !== "received" && r.status !== "approved" && (
                  <Button size="sm" variant="ghost" onClick={() => markReceived(r.id)}>Mark received</Button>
                )}
                <Badge
                  tone={r.is_overdue ? "risk" : r.status === "received" || r.status === "approved" ? "verified" : "pending"}
                  label={r.is_overdue ? "overdue" : r.status}
                  showTick
                />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
