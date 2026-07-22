"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Finding } from "@/lib/types";
import { Card, Badge, EmptyState, Button, Field, TextArea, Select, toneForSeverity } from "@/app/components/ui";

export default function FindingsPage() {
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState("");

  async function load() {
    const d = await api.get<Finding[]>("/api/findings");
    setFindings(d);
    setLoading(false);
  }
  useEffect(() => { load().catch(() => setLoading(false)); }, []);

  async function save(id: string) {
    await api.patch(`/api/findings/${id}`, {
      managementResponse: response || undefined,
      status: status || undefined,
    });
    setEditing(null);
    setResponse("");
    setStatus("");
    await load();
  }

  return (
    <div>
      <h1 className="mb-1 text-2xl" style={{ fontFamily: "var(--font-display)" }}>Findings register</h1>
      <p className="mb-8 text-sm" style={{ color: "var(--text-muted)" }}>
        Every issue raised, tracked to resolution — nothing is ever deleted
      </p>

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
                    <p className="mt-2 text-sm">
                      <span style={{ color: "var(--text-faint)" }}>Recommendation: </span>{f.recommendation}
                    </p>
                  )}
                  {f.management_response && (
                    <p className="mt-2 text-sm">
                      <span style={{ color: "var(--text-faint)" }}>Management response: </span>{f.management_response}
                    </p>
                  )}
                </div>
                <Badge tone={f.status === "resolved" || f.status === "closed" ? "verified" : "neutral"} label={f.status} />
              </div>

              {editing === f.id ? (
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
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
