"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Client, User } from "@/lib/types";
import { permsFor } from "@/lib/permissions";
import { Card, Button, EmptyState, Field, TextInput } from "@/app/components/ui";

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [me, setMe] = useState<User | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ companyName: "", industry: "", tin: "", address: "" });
  const [busy, setBusy] = useState(false);

  async function load() {
    const [c, u] = await Promise.all([
      api.get<Client[]>("/api/clients"),
      api.get<User>("/api/users/me"),
    ]);
    setClients(c); setMe(u);
  }
  useEffect(() => { load().catch(() => {}); }, []);

  const canCreate = me ? permsFor(me.role).canCreateClient : false;

  async function create() {
    if (!form.companyName.trim()) return;
    setBusy(true);
    try {
      await api.post("/api/clients", form);
      setForm({ companyName: "", industry: "", tin: "", address: "" });
      setShowForm(false);
      await load();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>Clients</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>The firm&apos;s client roster</p>
        </div>
        {canCreate && <Button onClick={() => setShowForm(!showForm)}>{showForm ? "Cancel" : "Add client"}</Button>}
      </div>

      {showForm && (
        <Card className="mb-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Company name"><TextInput value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} /></Field>
            <Field label="Industry"><TextInput value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} /></Field>
            <Field label="TIN"><TextInput value={form.tin} onChange={(e) => setForm({ ...form, tin: e.target.value })} /></Field>
            <Field label="Address"><TextInput value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          </div>
          <div className="mt-4">
            <Button onClick={create} disabled={busy || !form.companyName.trim()}>{busy ? "Saving…" : "Save client"}</Button>
          </div>
        </Card>
      )}

      {clients.length === 0 ? (
        <EmptyState message="No clients yet." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {clients.map((c) => (
            <Card key={c.id}>
              <p className="text-sm font-semibold">{c.company_name}</p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>{c.industry || "Industry not set"}</p>
              <div className="mt-3 flex items-center justify-between text-xs" style={{ color: "var(--text-faint)" }}>
                <span>{c.active_engagements_count} active</span>
                {c.tin && <span style={{ fontFamily: "var(--font-mono)" }}>TIN {c.tin}</span>}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
