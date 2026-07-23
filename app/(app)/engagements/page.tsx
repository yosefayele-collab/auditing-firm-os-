"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { permsFor } from "@/lib/permissions";
import type { Engagement, Client, User } from "@/lib/types";
import { Card, Badge, Button, EmptyState, Field, TextInput, Select } from "@/app/components/ui";

const phaseLabel: Record<string, string> = {
  planning: "Planning", fieldwork: "Fieldwork", review: "Manager review",
  partner_review: "Partner review", completed: "Completed",
};

function riskTone(risk: string) {
  if (risk === "high") return "risk" as const;
  if (risk === "medium") return "pending" as const;
  if (risk === "low") return "verified" as const;
  return "neutral" as const;
}

export default function EngagementsPage() {
  const [engagements, setEngagements] = useState<Engagement[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ clientId: "", title: "", riskLevel: "medium", deadline: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [e, c, u] = await Promise.all([
      api.get<Engagement[]>("/api/engagements"),
      api.get<Client[]>("/api/clients"),
      api.get<User>("/api/users/me"),
    ]);
    setEngagements(e); setClients(c); setUser(u); setLoading(false);
  }
  useEffect(() => { load().catch(() => setLoading(false)); }, []);

  const perms = user ? permsFor(user.role) : null;

  async function create() {
    if (!form.clientId || !form.title.trim()) return;
    setBusy(true); setError(null);
    try {
      await api.post("/api/engagements", form);
      setForm({ clientId: "", title: "", riskLevel: "medium", deadline: "" });
      setShowForm(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally { setBusy(false); }
  }

  return (
    <div>
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>Engagements</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            {perms?.firmWideView ? "Every audit engagement across the firm" : "Engagements you're staffed on"}
          </p>
        </div>
        {perms?.canCreateEngagement && (
          <Button onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "New engagement"}</Button>
        )}
      </div>

      {showForm && (
        <Card className="mb-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Client">
              <Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>
                <option value="">Select a client…</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
              </Select>
            </Field>
            <Field label="Engagement title">
              <TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. FY2026 Statutory Audit" />
            </Field>
            <Field label="Risk level">
              <Select value={form.riskLevel} onChange={(e) => setForm({ ...form, riskLevel: e.target.value })}>
                <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
              </Select>
            </Field>
            <Field label="Deadline">
              <TextInput type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            </Field>
          </div>
          {error && <p className="mt-3 text-xs" style={{ color: "var(--risk)" }}>{error}</p>}
          <div className="mt-4">
            <Button onClick={create} disabled={busy || !form.clientId || !form.title.trim()}>
              {busy ? "Creating…" : "Create engagement"}
            </Button>
          </div>
        </Card>
      )}

      {loading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>
      ) : engagements.length === 0 ? (
        <EmptyState message={perms?.canCreateEngagement ? "No engagements yet — create the first one above." : "You're not staffed on any engagements yet."} />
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
                  {eng.deadline && <span>Due {new Date(eng.deadline).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>}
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
