// DEMO API — fully in-memory, no backend. Mimics the real API's shapes and
// behavior (including the review-chain role enforcement) so the UI is
// unchanged. All state lives in module-level arrays and resets on refresh.

import * as seed from "./demoData";
import type { WorkpaperStatus } from "./types";

// Deep-clone the seed so a session can mutate freely; a full refresh re-imports fresh.
const db = {
  clients: structuredClone(seed.clients),
  engagements: structuredClone(seed.engagements),
  engagementTeams: structuredClone(seed.engagementTeams),
  workpapers: structuredClone(seed.workpapers),
  reviewHistories: structuredClone(seed.reviewHistories),
  comments: structuredClone(seed.comments),
  findings: structuredClone(seed.findings),
  tasks: structuredClone(seed.tasks),
  documentRequests: structuredClone(seed.documentRequests),
  notifications: structuredClone(seed.notifications),
};

function currentUser() {
  if (typeof window === "undefined") return seed.DEMO_USERS[0];
  const raw = sessionStorage.getItem("demoUser");
  return raw ? JSON.parse(raw) : seed.DEMO_USERS[0];
}

function delay<T>(value: T): Promise<T> {
  // Small delay so loading states are visible, making the demo feel real.
  return new Promise((r) => setTimeout(() => r(value), 120));
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// ---- Review chain (mirrors backend TRANSITIONS exactly) ----
const TRANSITIONS: Record<string, Record<string, string[]>> = {
  draft: { submitted: ["auditor", "senior_auditor", "manager", "partner", "super_admin"] },
  submitted: { in_review: ["manager", "partner", "super_admin"] },
  in_review: {
    needs_changes: ["manager", "partner", "super_admin"],
    reviewed: ["manager", "partner", "super_admin"],
  },
  needs_changes: { submitted: ["auditor", "senior_auditor", "manager", "partner", "super_admin"] },
  reviewed: {
    approved: ["partner", "super_admin"],
    needs_changes: ["partner", "super_admin"],
  },
  approved: {},
};

async function handleGet(path: string): Promise<unknown> {
  const [base, qs] = path.split("?");
  const params = new URLSearchParams(qs || "");

  if (base === "/api/users/me") return delay(currentUser());
  if (base === "/api/users/assignable") return delay(seed.assignableUsers);

  if (base === "/api/dashboard/stats") {
    const user = currentUser();
    const firmWide = user.role === "partner" || user.role === "super_admin";
    const pendingReviews = db.workpapers.filter((w) => ["submitted", "in_review", "reviewed", "needs_changes"].includes(w.status)).length;
    const highRisk = db.findings.filter((f) => ["high", "critical"].includes(f.severity) && !["resolved", "closed"].includes(f.status)).length;
    const overdueReq = db.documentRequests.filter((d) => d.is_overdue).length;
    const openTasks = db.tasks.filter((t) => t.status !== "completed").length;
    const overdueTasks = db.tasks.filter((t) => t.status !== "completed" && t.due_date && t.due_date < todayISO()).length;
    return delay({
      firmWide,
      activeEngagements: db.engagements.filter((e) => e.status === "active").length,
      completedEngagements: db.engagements.filter((e) => e.status === "completed").length,
      pendingReviews,
      highRiskFindings: highRisk,
      overdueRequests: overdueReq,
      openTasks,
      overdueTasks,
      unreadNotifications: db.notifications.filter((n) => !n.read_at).length,
      upcomingDeadlines: db.engagements
        .filter((e) => e.status === "active" && e.deadline)
        .sort((a, b) => (a.deadline! < b.deadline! ? -1 : 1))
        .slice(0, 5)
        .map((e) => ({ id: e.id, title: e.title, deadline: e.deadline!, client_name: e.client_name })),
    });
  }

  if (base === "/api/clients") return delay(db.clients);

  if (base === "/api/engagements") return delay(db.engagements);
  if (base.startsWith("/api/engagements/")) {
    const id = base.split("/")[3];
    const eng = db.engagements.find((e) => e.id === id);
    return delay({ ...eng, team: db.engagementTeams[id] || [] });
  }

  if (base === "/api/workpapers") {
    const engId = params.get("engagementId");
    return delay(engId ? db.workpapers.filter((w) => w.engagement_id === engId) : db.workpapers);
  }
  if (base.startsWith("/api/workpapers/")) {
    const id = base.split("/")[3];
    const wp = db.workpapers.find((w) => w.id === id);
    return delay({
      ...wp,
      reviewHistory: db.reviewHistories[id] || [],
      comments: db.comments[id] || [],
    });
  }

  if (base === "/api/findings") {
    const engId = params.get("engagementId");
    return delay(engId ? db.findings.filter((f) => f.engagement_id === engId) : db.findings);
  }

  if (base === "/api/tasks") {
    const mine = params.get("mine") === "true";
    const engId = params.get("engagementId");
    let result = db.tasks;
    if (engId) result = result.filter((t) => t.engagement_id === engId);
    if (mine) {
      const name = currentUser().full_name;
      result = result.filter((t) => t.assigned_to_name === name);
    }
    return delay(result);
  }

  if (base === "/api/document-requests") {
    const engId = params.get("engagementId");
    return delay(engId ? db.documentRequests.filter((d) => d.engagement_id === engId) : db.documentRequests);
  }

  if (base === "/api/notifications") {
    const unreadOnly = params.get("unreadOnly") === "true";
    return delay(unreadOnly ? db.notifications.filter((n) => !n.read_at) : db.notifications);
  }

  return delay([]);
}

async function handlePost(path: string, body?: Record<string, unknown>): Promise<unknown> {
  if (path === "/api/workpapers") {
    const wp = {
      id: "w" + Math.random().toString(36).slice(2, 8),
      engagement_id: body!.engagementId as string,
      section_id: null,
      section_name: null,
      title: body!.title as string,
      content: {},
      status: "draft" as WorkpaperStatus,
      prepared_by_name: currentUser().full_name,
      reviewed_by_name: null,
      created_at: todayISO(),
      updated_at: todayISO(),
    };
    db.workpapers.push(wp);
    return delay(wp);
  }

  if (path.match(/\/api\/workpapers\/.+\/transition/)) {
    const id = path.split("/")[3];
    const wp = db.workpapers.find((w) => w.id === id);
    if (!wp) throw new Error("Workpaper not found");
    const toStatus = body!.toStatus as string;
    const user = currentUser();
    const allowed = TRANSITIONS[wp.status]?.[toStatus];
    if (!allowed) {
      throw new Error(`Cannot move from '${wp.status}' to '${toStatus}'. Valid next states: ${Object.keys(TRANSITIONS[wp.status] || {}).join(", ") || "none (terminal state)"}`);
    }
    if (!allowed.includes(user.role)) {
      throw new Error(`Role '${user.role}' cannot perform this transition. No one may bypass the review chain.`);
    }
    const from = wp.status;
    wp.status = toStatus as WorkpaperStatus;
    if (toStatus === "reviewed" || toStatus === "in_review") wp.reviewed_by_name = user.full_name;
    if (!db.reviewHistories[id]) db.reviewHistories[id] = [];
    db.reviewHistories[id].push({
      id: "r" + Math.random().toString(36).slice(2, 8),
      from_status: from,
      to_status: toStatus,
      actor_name: user.full_name,
      note: (body!.note as string) || null,
      created_at: new Date().toISOString(),
    });
    return delay(wp);
  }

  if (path.match(/\/api\/workpapers\/.+\/comments/)) {
    const id = path.split("/")[3];
    if (!db.comments[id]) db.comments[id] = [];
    const c = {
      id: "cm" + Math.random().toString(36).slice(2, 8),
      author_name: currentUser().full_name,
      body: body!.body as string,
      created_at: new Date().toISOString(),
    };
    db.comments[id].push(c);
    return delay(c);
  }

  if (path === "/api/clients") {
    const c = {
      id: "c" + Math.random().toString(36).slice(2, 8),
      company_name: body!.companyName as string,
      industry: (body!.industry as string) || null,
      tin: (body!.tin as string) || null,
      address: (body!.address as string) || null,
      status: "active",
      assigned_partner_name: null,
      assigned_manager_name: null,
      active_engagements_count: "0",
    };
    db.clients.push(c);
    return delay(c);
  }

  if (path === "/api/auth/logout") return delay({ success: true });

  return delay({});
}

async function handlePatch(path: string, body?: Record<string, unknown>): Promise<unknown> {
  if (path.match(/\/api\/tasks\/.+\/status/)) {
    const id = path.split("/")[3];
    const task = db.tasks.find((t) => t.id === id);
    if (task) task.status = body!.status as string;
    return delay(task);
  }

  if (path.match(/\/api\/findings\/.+/)) {
    const id = path.split("/")[3];
    const f = db.findings.find((x) => x.id === id);
    if (f) {
      if (body!.managementResponse !== undefined) f.management_response = body!.managementResponse as string;
      if (body!.status) f.status = body!.status as string;
    }
    return delay(f);
  }

  if (path === "/api/notifications/read-all") {
    db.notifications.forEach((n) => { if (!n.read_at) n.read_at = new Date().toISOString(); });
    return delay({ success: true });
  }
  if (path.match(/\/api\/notifications\/.+\/read/)) {
    const id = path.split("/")[3];
    const n = db.notifications.find((x) => x.id === id);
    if (n) n.read_at = new Date().toISOString();
    return delay(n);
  }

  return delay({});
}

export const api = {
  get: <T = unknown>(path: string) => handleGet(path) as Promise<T>,
  post: <T = unknown>(path: string, body?: Record<string, unknown>) => handlePost(path, body) as Promise<T>,
  patch: <T = unknown>(path: string, body?: Record<string, unknown>) => handlePatch(path, body) as Promise<T>,
};

// Demo "login" — just stores the chosen role user in sessionStorage.
export async function apiLogin(email: string) {
  const user = seed.DEMO_USERS.find((u) => u.email === email) || seed.DEMO_USERS[0];
  return delay({ accessToken: "demo-token", user });
}

export async function apiLogout() {
  if (typeof window !== "undefined") {
    sessionStorage.clear();
    window.location.href = "/login";
  }
}

// PDF reports aren't generated in the demo; produce a friendly placeholder blob.
// Accepts a path to match the real signature, though it's unused here.
export async function apiDownload(_path?: string): Promise<Blob> {
  void _path;
  const text = "This is a demo. In the full system, this downloads a generated PDF report from live data.";
  return new Blob([text], { type: "text/plain" });
}

export const API_URL = "";
