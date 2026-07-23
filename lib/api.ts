// DEMO API — fully in-memory, no backend. Mimics the real API's shapes and
// behaviour (including review-chain role enforcement and role-scoped data)
// so the UI code matches the real frontend. Resets on refresh.

import * as seed from "./demoData";
import { permsFor } from "./permissions";
import type { WorkpaperStatus } from "./types";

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
  return new Promise((r) => setTimeout(() => r(value), 120));
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function newId(prefix: string) {
  return prefix + Math.random().toString(36).slice(2, 8);
}

// Engagements this user is allowed to see. Partners/managers see everything;
// juniors and seniors only see engagements they're staffed on.
function visibleEngagementIds(): string[] {
  const user = currentUser();
  if (permsFor(user.role).firmWideView) return db.engagements.map((e) => e.id);
  return Object.entries(db.engagementTeams)
    .filter(([, team]) => team.some((m) => m.id === user.id))
    .map(([engId]) => engId);
}

// ---- Review chain (mirrors the backend TRANSITIONS exactly) ----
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
  const user = currentUser();
  const perms = permsFor(user.role);
  const visible = visibleEngagementIds();

  if (base === "/api/users/me") return delay(currentUser());
  if (base === "/api/users/assignable") return delay(seed.assignableUsers);

  if (base === "/api/dashboard/stats") {
    const myEngagements = db.engagements.filter((e) => visible.includes(e.id));
    const scopedWps = db.workpapers.filter((w) => visible.includes(w.engagement_id));
    const scopedFindings = db.findings.filter((f) => visible.includes(f.engagement_id));
    const scopedDocs = db.documentRequests.filter((d) => visible.includes(d.engagement_id));
    const myTasks = perms.firmWideView
      ? db.tasks
      : db.tasks.filter((t) => t.assigned_to_name === user.full_name);

    // Reviews *awaiting this user's action*, not just anything in flight.
    let pendingReviews = 0;
    if (perms.canApprove) pendingReviews = scopedWps.filter((w) => w.status === "reviewed").length;
    else if (perms.canReview) pendingReviews = scopedWps.filter((w) => ["submitted", "in_review"].includes(w.status)).length;
    else pendingReviews = scopedWps.filter((w) => w.status === "needs_changes").length;

    return delay({
      firmWide: perms.firmWideView,
      role: user.role,
      activeEngagements: myEngagements.filter((e) => e.status === "active").length,
      completedEngagements: myEngagements.filter((e) => e.status === "completed").length,
      pendingReviews,
      highRiskFindings: scopedFindings.filter((f) => ["high", "critical"].includes(f.severity) && !["resolved", "closed"].includes(f.status)).length,
      overdueRequests: scopedDocs.filter((d) => d.is_overdue).length,
      openTasks: myTasks.filter((t) => t.status !== "completed").length,
      overdueTasks: myTasks.filter((t) => t.status !== "completed" && t.due_date && t.due_date < todayISO()).length,
      unreadNotifications: db.notifications.filter((n) => !n.read_at).length,
      upcomingDeadlines: myEngagements
        .filter((e) => e.status === "active" && e.deadline)
        .sort((a, b) => (a.deadline! < b.deadline! ? -1 : 1))
        .slice(0, 5)
        .map((e) => ({ id: e.id, title: e.title, deadline: e.deadline!, client_name: e.client_name })),
    });
  }

  if (base === "/api/clients") return delay(db.clients);

  if (base === "/api/engagements") {
    return delay(db.engagements.filter((e) => visible.includes(e.id)));
  }
  if (base.startsWith("/api/engagements/")) {
    const id = base.split("/")[3];
    const eng = db.engagements.find((e) => e.id === id);
    if (!eng) throw new Error("Engagement not found");
    return delay({ ...eng, team: db.engagementTeams[id] || [] });
  }

  if (base === "/api/workpapers") {
    const engId = params.get("engagementId");
    let result = db.workpapers.filter((w) => visible.includes(w.engagement_id));
    if (engId) result = result.filter((w) => w.engagement_id === engId);
    return delay(result);
  }
  if (base.startsWith("/api/workpapers/")) {
    const id = base.split("/")[3];
    const wp = db.workpapers.find((w) => w.id === id);
    if (!wp) throw new Error("Workpaper not found");
    return delay({ ...wp, reviewHistory: db.reviewHistories[id] || [], comments: db.comments[id] || [] });
  }

  if (base === "/api/findings") {
    const engId = params.get("engagementId");
    let result = db.findings.filter((f) => visible.includes(f.engagement_id));
    if (engId) result = result.filter((f) => f.engagement_id === engId);
    return delay(result);
  }

  if (base === "/api/tasks") {
    const mine = params.get("mine") === "true";
    const engId = params.get("engagementId");
    let result = db.tasks.filter((t) => !t.engagement_id || visible.includes(t.engagement_id));
    // Juniors always see only their own work
    if (mine || !perms.firmWideView) result = result.filter((t) => t.assigned_to_name === user.full_name);
    if (engId) result = result.filter((t) => t.engagement_id === engId);
    return delay(result);
  }

  if (base === "/api/document-requests") {
    const engId = params.get("engagementId");
    let result = db.documentRequests.filter((d) => visible.includes(d.engagement_id));
    if (engId) result = result.filter((d) => d.engagement_id === engId);
    return delay(result);
  }

  if (base === "/api/notifications") {
    const unreadOnly = params.get("unreadOnly") === "true";
    return delay(unreadOnly ? db.notifications.filter((n) => !n.read_at) : db.notifications);
  }

  return delay([]);
}

async function handlePost(path: string, body?: Record<string, unknown>): Promise<unknown> {
  const user = currentUser();
  const perms = permsFor(user.role);

  if (path === "/api/clients") {
    if (!perms.canCreateClient) throw new Error(`A ${perms.label} can't add clients. Try as a Manager or Partner.`);
    const c = {
      id: newId("c"),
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

  if (path === "/api/engagements") {
    if (!perms.canCreateEngagement) throw new Error(`A ${perms.label} can't open engagements. Try as a Manager or Partner.`);
    const client = db.clients.find((c) => c.id === body!.clientId);
    const e = {
      id: newId("e"),
      client_id: body!.clientId as string,
      client_name: client?.company_name || "Unknown client",
      title: body!.title as string,
      phase: "planning",
      risk_level: (body!.riskLevel as string) || "unassessed",
      deadline: (body!.deadline as string) || null,
      completion_percentage: 0,
      status: "active",
    };
    db.engagements.push(e);
    // Staff the creator on it so it stays visible to them
    db.engagementTeams[e.id] = [{ id: user.id, full_name: user.full_name, role: user.role, role_on_engagement: "lead" }];
    if (client) client.active_engagements_count = String(Number(client.active_engagements_count) + 1);
    return delay(e);
  }

  if (path === "/api/workpapers") {
    if (!perms.canCreateWorkpaper) throw new Error(`A ${perms.label} can't add workpapers.`);
    const wp = {
      id: newId("w"),
      engagement_id: body!.engagementId as string,
      section_id: null,
      section_name: (body!.section as string) || null,
      title: body!.title as string,
      content: {},
      status: "draft" as WorkpaperStatus,
      prepared_by_name: user.full_name,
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
    const allowed = TRANSITIONS[wp.status]?.[toStatus];
    if (!allowed) {
      throw new Error(`Cannot move from '${wp.status}' to '${toStatus}'. Valid next states: ${Object.keys(TRANSITIONS[wp.status] || {}).join(", ") || "none (terminal state)"}`);
    }
    if (!allowed.includes(user.role)) {
      throw new Error(`A ${perms.label} can't perform this step. No one may bypass the review chain.`);
    }
    const from = wp.status;
    wp.status = toStatus as WorkpaperStatus;
    if (toStatus === "reviewed" || toStatus === "in_review") wp.reviewed_by_name = user.full_name;
    if (!db.reviewHistories[id]) db.reviewHistories[id] = [];
    db.reviewHistories[id].push({
      id: newId("r"),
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
    const c = { id: newId("cm"), author_name: user.full_name, body: body!.body as string, created_at: new Date().toISOString() };
    db.comments[id].push(c);
    return delay(c);
  }

  if (path === "/api/findings") {
    if (!perms.canCreateFinding) throw new Error(`A ${perms.label} can't raise findings. Try as a Senior Auditor, Manager, or Partner.`);
    const eng = db.engagements.find((e) => e.id === body!.engagementId);
    const f = {
      id: newId("f"),
      engagement_id: body!.engagementId as string,
      engagement_title: eng?.title || "Unknown engagement",
      title: body!.title as string,
      description: (body!.description as string) || null,
      severity: (body!.severity as "low" | "medium" | "high" | "critical") || "medium",
      recommendation: (body!.recommendation as string) || null,
      management_response: null,
      resolution: null,
      status: "open",
      assigned_to_name: (body!.assignedToName as string) || null,
    };
    db.findings.unshift(f);
    return delay(f);
  }

  if (path === "/api/tasks") {
    if (!perms.canCreateTask) throw new Error(`A ${perms.label} can't assign tasks. Try as a Manager or Partner.`);
    const eng = db.engagements.find((e) => e.id === body!.engagementId);
    const t = {
      id: newId("t"),
      engagement_id: (body!.engagementId as string) || null,
      engagement_title: eng?.title || null,
      title: body!.title as string,
      description: (body!.description as string) || null,
      priority: (body!.priority as "low" | "medium" | "high" | "urgent") || "medium",
      status: "not_started",
      due_date: (body!.dueDate as string) || null,
      assigned_to_name: (body!.assignedToName as string) || null,
    };
    db.tasks.unshift(t);
    // Notify the assignee, like the real backend does
    if (t.assigned_to_name) {
      db.notifications.unshift({
        id: newId("n"), type: "task_assigned",
        title: `New task assigned: ${t.title}`,
        body: `Assigned by ${user.full_name}`,
        entity_type: "task", entity_id: t.id,
        read_at: null, created_at: new Date().toISOString(),
      });
    }
    return delay(t);
  }

  if (path === "/api/document-requests") {
    if (!perms.canCreateDocRequest) throw new Error(`A ${perms.label} can't create document requests.`);
    const d = {
      id: newId("d"),
      engagement_id: body!.engagementId as string,
      title: body!.title as string,
      description: (body!.description as string) || null,
      due_date: (body!.dueDate as string) || null,
      status: "requested",
      file_count: "0",
      is_overdue: false,
    };
    db.documentRequests.unshift(d);
    return delay(d);
  }

  // Simulated file upload against a document request
  if (path.match(/\/api\/document-requests\/.+\/files/)) {
    const id = path.split("/")[3];
    const d = db.documentRequests.find((x) => x.id === id);
    if (d) {
      d.file_count = String(Number(d.file_count) + 1);
      d.status = "received";
      d.is_overdue = false;
    }
    return delay(d);
  }

  if (path === "/api/auth/logout") return delay({ success: true });

  return delay({});
}

async function handlePatch(path: string, body?: Record<string, unknown>): Promise<unknown> {
  const user = currentUser();
  const perms = permsFor(user.role);

  if (path.match(/\/api\/tasks\/.+\/status/)) {
    const id = path.split("/")[3];
    const task = db.tasks.find((t) => t.id === id);
    if (task) task.status = body!.status as string;
    return delay(task);
  }

  if (path.match(/\/api\/engagements\/.+\/phase/)) {
    const id = path.split("/")[3];
    const eng = db.engagements.find((e) => e.id === id);
    if (!perms.canCreateEngagement) throw new Error(`A ${perms.label} can't change the engagement phase.`);
    if (eng) eng.phase = body!.phase as string;
    return delay(eng);
  }

  if (path.match(/^\/api\/findings\/[^/]+$/)) {
    if (!perms.canRespondToFindings) throw new Error(`A ${perms.label} can't record management responses. Try as a Manager or Partner.`);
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

export async function apiDownload(_path?: string): Promise<Blob> {
  void _path;
  const text = "This is a demo. In the full system this downloads a generated PDF report built from live engagement data.";
  return new Blob([text], { type: "text/plain" });
}

export const API_URL = "";
