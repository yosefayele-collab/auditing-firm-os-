"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Notification } from "@/lib/types";
import { Card, Button, EmptyState } from "@/app/components/ui";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const d = await api.get<Notification[]>("/api/notifications");
    setNotifications(d);
    setLoading(false);
  }
  useEffect(() => { load().catch(() => setLoading(false)); }, []);

  async function markAllRead() {
    await api.patch("/api/notifications/read-all");
    await load();
  }
  async function markRead(id: string) {
    await api.patch(`/api/notifications/${id}/read`);
    await load();
  }

  const hasUnread = notifications.some((n) => !n.read_at);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)" }}>Notifications</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>Assignments, reviews, and alerts</p>
        </div>
        {hasUnread && <Button variant="ghost" size="sm" onClick={markAllRead}>Mark all read</Button>}
      </div>

      {loading ? (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>Loading…</p>
      ) : notifications.length === 0 ? (
        <EmptyState message="You're all caught up." />
      ) : (
        <div className="flex flex-col gap-2">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className="!py-3"
              onClick={n.read_at ? undefined : () => markRead(n.id)}
            >
              <div className="flex items-start gap-3">
                {!n.read_at && <div className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full" style={{ background: "var(--verified)" }} />}
                <div className={n.read_at ? "opacity-60" : ""}>
                  <p className="text-sm font-medium">{n.title}</p>
                  {n.body && <p className="text-xs" style={{ color: "var(--text-muted)" }}>{n.body}</p>}
                  <p className="mt-1 text-xs" style={{ color: "var(--text-faint)", fontFamily: "var(--font-mono)" }}>
                    {new Date(n.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
