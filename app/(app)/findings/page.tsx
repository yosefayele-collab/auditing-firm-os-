"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { permsFor } from "@/lib/permissions";
import type { Finding, Engagement, User } from "@/lib/types";
import { Card, Badge, EmptyState, Button, Field, TextInput, TextArea, Select, toneForSeverity } from "@/app/components/ui";

export default function FindingsPage() {
  const [findings, setFindings] = useState<Finding[]>([]);
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ engagementId: "", title: "", description: "", severity: "medium", recommendation: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [f, e, u] = await Promise.all([
      api.get<Finding[]>("/api/findings"),
      api.get<Engagement[]>("/api/engagements"),
      api.get<User>("/api/users/me"),
    ]);
    setFindings(f); setEngagements(e); setUser(u); setLoading(false);
  }
  useEffect(() => { load().catch(() => setLoading(false)); }, []);

  const perms = user ? permsFor(user.role) : null;

  async function create() {
    if (!form.engagementId || !form.title.trim()) return;
    setBusy(true); setError(null);
    try {
      await api.post("/api/findings", form);
      setForm({ engagementId: "", title: "", description: "", severity: "medium", recommendation: "" });
      setShowForm(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally { setBusy(false); }
  }

  async function save(id: string) {
    setError(null);
    try {
      await api.patch(`/api/findings/${id}`, {
        managementResponse: response || undefined,
        status: status || undefined,
      });
      setEditing(null); setResponse(""); setStatus("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    }
  }

  return (
    <div>
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>Findings register</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Every issue raised, tracked to resolution — nothing is ever deleted
          </p>
        </div>
        {perms?.canCreateFinding && (
          <Button onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "Raise finding"}</Button>
        )}
      </div>

      {showForm && (
        <Card className="mb-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Engagement">
              <Select value={form.engagementId} onChange={(e) => setForm({ ...form, engagementId: e.target.value })}>
                <option value="">Select…</option>
                {engagements.map((e) => <option key={e.id} value={e.id}>{e.client_name} — {e.title}</option>)}
              </Select>
            </Field>
            <Field label="Severity">
              <Select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                <option value="low">Low</option><option value="medium">Medium</option>
                <option value="high">High</option><option value="critical">Critical</option>
              </Select>
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Title">
              <TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Bank reconciliations not performed monthly" />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Description">
              <TextArea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
            </Field>
          </div>
          <div className="mt-4">
            <Field label="Recommendation">
              <TextArea value={form.recommendation} onChange={(e) => setForm({ ...form, recommendation: e.target.value })} rows={2} />
            </Field>
          </div>
          {error && <p className="mt-3 text-xs" style={{ color: "var(--risk)" }}>{error}</p>}
          <div className="mt-4">
            <Button onClick={create} disabled={busy || !form.engagementId || !form.title.trim()}>
              {busy ? "Saving…" : "Raise finding"}
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>
      ) : findings.length === 0 ? (
        <EmptyState message="No findings recorded yet." />
      ) : (
        <div className="flex flex-col gap-3">
          {findings.map((f) => (
            <Card key={f.id}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Badge tone={toneForSeverity(f.severity)} label={f.severity} />
                    <p className="text-sm font-semibold">{f.title}</p>
                  </div>
                  <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>{f.engagement_title}</p>
                  {f.description && <p className="mt-2 text-sm" style={{ color: "var(--text-muted)" }}>{f.description}</p>}
                  {f.recommendation && (
                    <p className="mt-2 text-sm"><span style={{ color: "var(--text-faint)" }}>Recommendation: </span>{f.recommendation}</p>
                  )}
                  {f.management_response && (
                    <p className="mt-2 text-sm"><span style={{ color: "var(--text-faint)" }}>Management response: </span>{f.management_response}</p>
                  )}
                </div>
                <Badge tone={f.status === "resolved" || f.status === "closed" ? "verified" : "neutral"} label={f.status} />
              </div>

              {perms?.canRespondToFindings && (editing === f.id ? (
                <div className="mt-4 border-t pt-4" style={{ borderColor: "var(--border)" }}>
                  <Field label="Management response">
                    <TextArea value={response} onChange={(e) => setResponse(e.target.value)} rows={2} />
                  </Field>
                  <div className="mt-3">
                    <Field label="Status">
                      <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="">Keep current</option>
                        <option value="open">Open</option>
                        <option value="management_responded">Management responded</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </Select>
                    </Field>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" onClick={() => save(f.id)}>Save</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <div className="mt-3">
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(f.id); setResponse(f.management_response || ""); setStatus(""); }}>
                    Update
                  </Button>
                </div>
              ))}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
