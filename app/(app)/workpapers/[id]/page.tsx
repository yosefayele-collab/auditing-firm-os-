"use client";
import { useEffect, useState, use } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { Workpaper, ReviewLogEntry, Comment, User, WorkpaperStatus } from "@/lib/types";
import { Card, Badge, Button, Field, TextArea, toneForWorkpaper } from "@/app/components/ui";
import { Tick } from "@/app/components/Tick";

interface WorkpaperDetail extends Workpaper {
  reviewHistory: ReviewLogEntry[];
  comments: Comment[];
}

// Mirror of the backend's allowed transitions + which roles may perform them.
// The backend is the source of truth and will reject anything invalid; this
// just decides which buttons to show so users aren't offered dead ends.
const TRANSITIONS: Record<string, { to: WorkpaperStatus; label: string; roles: string[]; variant?: "primary" | "ghost" | "danger" }[]> = {
  draft: [{ to: "submitted", label: "Submit for review", roles: ["auditor", "senior_auditor", "manager", "partner", "super_admin"] }],
  submitted: [{ to: "in_review", label: "Start review", roles: ["manager", "partner", "super_admin"] }],
  in_review: [
    { to: "reviewed", label: "Mark reviewed", roles: ["manager", "partner", "super_admin"] },
    { to: "needs_changes", label: "Request changes", roles: ["manager", "partner", "super_admin"], variant: "danger" },
  ],
  needs_changes: [{ to: "submitted", label: "Resubmit", roles: ["auditor", "senior_auditor", "manager", "partner", "super_admin"] }],
  reviewed: [
    { to: "approved", label: "Approve", roles: ["partner", "super_admin"] },
    { to: "needs_changes", label: "Send back", roles: ["partner", "super_admin"], variant: "danger" },
  ],
  approved: [],
};

const STEPS = ["draft", "submitted", "in_review", "reviewed", "approved"];

export default function WorkpaperDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [wp, setWp] = useState<WorkpaperDetail | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [note, setNote] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [w, u] = await Promise.all([
      api.get<WorkpaperDetail>(`/api/workpapers/${id}`),
      api.get<User>("/api/users/me"),
    ]);
    setWp(w);
    setUser(u);
  }

  useEffect(() => { load().catch((e) => setError(e.message)); }, [id]);

  async function transition(toStatus: string) {
    setBusy(true);
    setError(null);
    try {
      await api.post(`/api/workpapers/${id}/transition`, { toStatus, note: note.trim() || undefined });
      setNote("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Transition failed");
    } finally {
      setBusy(false);
    }
  }

  async function addComment() {
    if (!comment.trim()) return;
    setBusy(true);
    try {
      await api.post(`/api/workpapers/${id}/comments`, { body: comment.trim() });
      setComment("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!wp) {
    return error
      ? <p className="text-sm" style={{ color: "var(--risk)" }}>{error}</p>
      : <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>;
  }

  const available = (TRANSITIONS[wp.status] || []).filter((t) => !user || t.roles.includes(user.role));
  const currentStepIndex = STEPS.indexOf(wp.status === "needs_changes" ? "submitted" : wp.status);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/engagements/${wp.engagement_id}`} className="text-xs" style={{ color: "var(--text-muted)" }}>← Engagement</Link>
      <div className="mb-6 mt-2 flex items-start justify-between">
        <div>
          <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>{wp.title}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Prepared by {wp.prepared_by_name || "—"}
          </p>
        </div>
        <Badge tone={toneForWorkpaper(wp.status)} label={wp.status} showTick />
      </div>

      {/* Review chain progress */}
      <Card className="mb-6">
        <p className="mb-4 text-xs font-semibold" style={{ color: "var(--text-muted)" }}>Review chain</p>
        <div className="flex items-center">
          {STEPS.map((step, i) => {
            const done = i < currentStepIndex || wp.status === "approved";
            const current = i === currentStepIndex && wp.status !== "approved";
            return (
              <div key={step} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center">
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full text-xs"
                    style={{
                      background: done ? "var(--verified)" : current ? "var(--pending-bg)" : "var(--surface-raised)",
                      color: done ? "var(--bg)" : current ? "var(--pending)" : "var(--text-faint)",
                      border: current ? "1px solid var(--pending)" : "none",
                    }}
                  >
                    {done ? <span className="tick h-3.5 w-3.5"><Tick /></span> : i + 1}
                  </div>
                  <span className="mt-1.5 text-[10px] capitalize" style={{ color: "var(--text-faint)" }}>
                    {step.replace(/_/g, " ")}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className="mx-1 h-px flex-1" style={{ background: done ? "var(--verified)" : "var(--border)" }} />
                )}
              </div>
            );
          })}
        </div>
        {wp.status === "needs_changes" && (
          <p className="mt-4 text-xs" style={{ color: "var(--risk)" }}>
            Changes were requested — the preparer needs to resubmit.
          </p>
        )}
      </Card>

      {/* Actions */}
      {available.length > 0 ? (
        <Card className="mb-6">
          <p className="mb-3 text-xs font-semibold" style={{ color: "var(--text-muted)" }}>Your actions</p>
          <Field label="Note (optional — recorded in the review trail)">
            <TextArea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="e.g. Reconciliation verified against bank confirmation." />
          </Field>
          <div className="mt-3 flex gap-2">
            {available.map((t) => (
              <Button key={t.to} variant={t.variant || "primary"} disabled={busy} onClick={() => transition(t.to)}>
                {t.label}
              </Button>
            ))}
          </div>
          {error && <p className="mt-3 text-xs" style={{ color: "var(--risk)" }}>{error}</p>}
        </Card>
      ) : (
        <Card className="mb-6">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            {wp.status === "approved"
              ? "This workpaper is approved and final. Its record can't be changed."
              : "No actions available to you at this stage. The next step belongs to another role in the review chain."}
          </p>
        </Card>
      )}

      {/* Review history */}
      <section className="mb-6">
        <h2 className="mb-3 text-sm font-semibold" style={{ color: "var(--text-muted)" }}>Review history</h2>
        {wp.reviewHistory.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text-faint)" }}>No transitions yet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {wp.reviewHistory.map((h) => (
              <div key={h.id} className="flex gap-3">
                <div className="mt-1 h-2 w-2 flex-shrink-0 rounded-full" style={{ background: "var(--verified)" }} />
                <div>
                  <p className="text-sm">
                    <span style={{ color: "var(--text-primary)" }}>{h.actor_name || "Someone"}</span>
                    <span style={{ color: "var(--text-muted)" }}> moved this to </span>
                    <span style={{ color: "var(--text-primary)" }}>{h.to_status.replace(/_/g, " ")}</span>
                  </p>
                  {h.note && <p className="text-xs" style={{ color: "var(--text-muted)" }}>&ldquo;{h.note}&rdquo;</p>}
                  <p className="text-xs" style={{ color: "var(--text-faint)", fontFamily: "var(--font-mono)" }}>
                    {new Date(h.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Comments */}
      <section>
        <h2 className="mb-3 text-sm font-semibold" style={{ color: "var(--text-muted)" }}>Comments</h2>
        <div className="mb-3 flex flex-col gap-2">
          {wp.comments.map((c) => (
            <Card key={c.id} className="!py-3">
              <p className="text-sm">{c.body}</p>
              <p className="mt-1 text-xs" style={{ color: "var(--text-faint)" }}>
                {c.author_name} · {new Date(c.created_at).toLocaleDateString()}
              </p>
            </Card>
          ))}
        </div>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <TextArea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="Add a comment…" />
          </div>
          <Button onClick={addComment} disabled={busy || !comment.trim()}>Post</Button>
        </div>
      </section>
    </div>
  );
}
