// In-memory demo dataset. Resets on every page refresh (no persistence).
// Shapes match the real backend API exactly so the UI code is unchanged.

import type {
  Client, Engagement, Workpaper, Finding, Task, DocumentRequest,
  Notification, ReviewLogEntry, Comment, AssignableUser,
} from "./types";

export const DEMO_USERS = [
  { id: "u1", full_name: "Selamawit Bekele", email: "partner@demo.et", role: "partner" as const },
  { id: "u2", full_name: "Dawit Tesfaye", email: "manager@demo.et", role: "manager" as const },
  { id: "u3", full_name: "Hanna Girma", email: "senior@demo.et", role: "senior_auditor" as const },
  { id: "u4", full_name: "Yonas Alemu", email: "auditor@demo.et", role: "auditor" as const },
];

export const assignableUsers: AssignableUser[] = DEMO_USERS.map((u) => ({
  id: u.id, full_name: u.full_name, role: u.role,
}));

export const clients: Client[] = [
  { id: "c1", company_name: "Abay Trading PLC", industry: "Import / Export", tin: "0012345678", address: "Bole, Addis Ababa", status: "active", assigned_partner_name: "Selamawit Bekele", assigned_manager_name: "Dawit Tesfaye", active_engagements_count: "1" },
  { id: "c2", company_name: "Nile Fabrics Ltd", industry: "Manufacturing", tin: "0023456789", address: "Kality, Addis Ababa", status: "active", assigned_partner_name: "Selamawit Bekele", assigned_manager_name: "Dawit Tesfaye", active_engagements_count: "1" },
  { id: "c3", company_name: "Sheba Logistics", industry: "Transport", tin: "0034567890", address: "Jimma", status: "active", assigned_partner_name: "Selamawit Bekele", assigned_manager_name: "Dawit Tesfaye", active_engagements_count: "1" },
  { id: "c4", company_name: "Merkato Retail Group", industry: "Retail", tin: "0045678901", address: "Merkato, Addis Ababa", status: "active", assigned_partner_name: "Selamawit Bekele", assigned_manager_name: "Dawit Tesfaye", active_engagements_count: "1" },
];

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export const engagements: Engagement[] = [
  { id: "e1", client_id: "c1", client_name: "Abay Trading PLC", title: "FY2025 Statutory Audit", phase: "fieldwork", risk_level: "medium", deadline: daysFromNow(24), completion_percentage: 62, status: "active" },
  { id: "e2", client_id: "c2", client_name: "Nile Fabrics Ltd", title: "FY2025 Statutory Audit", phase: "review", risk_level: "high", deadline: daysFromNow(10), completion_percentage: 88, status: "active" },
  { id: "e3", client_id: "c3", client_name: "Sheba Logistics", title: "Tax Compliance Review", phase: "planning", risk_level: "low", deadline: daysFromNow(50), completion_percentage: 15, status: "active" },
  { id: "e4", client_id: "c4", client_name: "Merkato Retail Group", title: "FY2025 Statutory Audit", phase: "partner_review", risk_level: "medium", deadline: daysFromNow(6), completion_percentage: 95, status: "active" },
];

export const engagementTeams: Record<string, { id: string; full_name: string; role: string; role_on_engagement: string | null }[]> = {
  e1: [
    { id: "u2", full_name: "Dawit Tesfaye", role: "manager", role_on_engagement: "manager" },
    { id: "u3", full_name: "Hanna Girma", role: "senior_auditor", role_on_engagement: "senior" },
    { id: "u4", full_name: "Yonas Alemu", role: "auditor", role_on_engagement: "staff" },
  ],
  e2: [
    { id: "u2", full_name: "Dawit Tesfaye", role: "manager", role_on_engagement: "manager" },
    { id: "u3", full_name: "Hanna Girma", role: "senior_auditor", role_on_engagement: "senior" },
  ],
  e3: [{ id: "u4", full_name: "Yonas Alemu", role: "auditor", role_on_engagement: "staff" }],
  e4: [{ id: "u2", full_name: "Dawit Tesfaye", role: "manager", role_on_engagement: "manager" }],
};

export const workpapers: Workpaper[] = [
  { id: "w1", engagement_id: "e1", section_id: "s1", section_name: "Cash", title: "Cash — bank confirmations", content: {}, status: "reviewed", prepared_by_name: "Yonas Alemu", reviewed_by_name: "Dawit Tesfaye", created_at: daysFromNow(-12), updated_at: daysFromNow(-2) },
  { id: "w2", engagement_id: "e1", section_id: "s2", section_name: "Receivables", title: "Receivables — aging analysis", content: {}, status: "in_review", prepared_by_name: "Yonas Alemu", reviewed_by_name: null, created_at: daysFromNow(-8), updated_at: daysFromNow(-1) },
  { id: "w3", engagement_id: "e1", section_id: "s3", section_name: "Revenue", title: "Revenue — cut-off testing", content: {}, status: "submitted", prepared_by_name: "Hanna Girma", reviewed_by_name: null, created_at: daysFromNow(-5), updated_at: daysFromNow(-1) },
  { id: "w4", engagement_id: "e1", section_id: "s4", section_name: "Payroll", title: "Payroll — sample recalculation", content: {}, status: "draft", prepared_by_name: "Yonas Alemu", reviewed_by_name: null, created_at: daysFromNow(-3), updated_at: daysFromNow(-3) },
  { id: "w5", engagement_id: "e2", section_id: "s1", section_name: "Inventory", title: "Inventory — count observation", content: {}, status: "needs_changes", prepared_by_name: "Hanna Girma", reviewed_by_name: "Dawit Tesfaye", created_at: daysFromNow(-15), updated_at: daysFromNow(-4) },
  { id: "w6", engagement_id: "e2", section_id: "s2", section_name: "Completion", title: "Completion — final analytical review", content: {}, status: "approved", prepared_by_name: "Dawit Tesfaye", reviewed_by_name: "Selamawit Bekele", created_at: daysFromNow(-20), updated_at: daysFromNow(-3) },
];

export const reviewHistories: Record<string, ReviewLogEntry[]> = {
  w1: [
    { id: "r1", from_status: "draft", to_status: "submitted", actor_name: "Yonas Alemu", note: "Confirmations received from all three banks.", created_at: daysFromNow(-6) },
    { id: "r2", from_status: "submitted", to_status: "in_review", actor_name: "Dawit Tesfaye", note: null, created_at: daysFromNow(-4) },
    { id: "r3", from_status: "in_review", to_status: "reviewed", actor_name: "Dawit Tesfaye", note: "Agrees to ledger. Ready for partner.", created_at: daysFromNow(-2) },
  ],
  w5: [
    { id: "r4", from_status: "draft", to_status: "submitted", actor_name: "Hanna Girma", note: null, created_at: daysFromNow(-10) },
    { id: "r5", from_status: "submitted", to_status: "in_review", actor_name: "Dawit Tesfaye", note: null, created_at: daysFromNow(-6) },
    { id: "r6", from_status: "in_review", to_status: "needs_changes", actor_name: "Dawit Tesfaye", note: "Count sheets missing for the Kality warehouse — please attach.", created_at: daysFromNow(-4) },
  ],
  w6: [
    { id: "r7", from_status: "draft", to_status: "submitted", actor_name: "Dawit Tesfaye", note: null, created_at: daysFromNow(-12) },
    { id: "r8", from_status: "submitted", to_status: "in_review", actor_name: "Selamawit Bekele", note: null, created_at: daysFromNow(-8) },
    { id: "r9", from_status: "in_review", to_status: "reviewed", actor_name: "Selamawit Bekele", note: null, created_at: daysFromNow(-5) },
    { id: "r10", from_status: "reviewed", to_status: "approved", actor_name: "Selamawit Bekele", note: "Signed off.", created_at: daysFromNow(-3) },
  ],
};

export const comments: Record<string, Comment[]> = {
  w2: [
    { id: "cm1", author_name: "Dawit Tesfaye", body: "Please split out balances over 90 days into a separate column.", created_at: daysFromNow(-1) },
  ],
};

export const findings: Finding[] = [
  { id: "f1", engagement_id: "e2", engagement_title: "FY2025 Statutory Audit", title: "Late bank reconciliation", description: "December reconciliation performed three weeks after month end.", severity: "high", recommendation: "Reconcile within 5 working days of month end.", management_response: null, resolution: null, status: "open", assigned_to_name: "Hanna Girma" },
  { id: "f2", engagement_id: "e1", engagement_title: "FY2025 Statutory Audit", title: "Missing purchase approvals", description: "3 of 25 sampled purchases lacked documented approval.", severity: "medium", recommendation: "Enforce approval workflow before payment.", management_response: "Approval matrix updated Jan 2026.", resolution: null, status: "management_responded", assigned_to_name: "Yonas Alemu" },
  { id: "f3", engagement_id: "e2", engagement_title: "FY2025 Statutory Audit", title: "Inventory obsolescence not provided for", description: "Slow-moving stock identified with no provision.", severity: "critical", recommendation: "Record a provision based on aging policy.", management_response: null, resolution: null, status: "open", assigned_to_name: "Dawit Tesfaye" },
  { id: "f4", engagement_id: "e1", engagement_title: "FY2025 Statutory Audit", title: "Petty cash count variance", description: "Minor variance of ETB 340 at count date.", severity: "low", recommendation: "Investigate and document variances at each count.", management_response: "Resolved — receipt located.", resolution: "Closed, no adjustment needed.", status: "resolved", assigned_to_name: "Yonas Alemu" },
];

export const tasks: Task[] = [
  { id: "t1", engagement_id: "e1", engagement_title: "FY2025 Statutory Audit", title: "Follow up on receivables confirmations", description: null, priority: "high", status: "in_progress", due_date: daysFromNow(3), assigned_to_name: "Yonas Alemu" },
  { id: "t2", engagement_id: "e1", engagement_title: "FY2025 Statutory Audit", title: "Recalculate depreciation schedule", description: null, priority: "medium", status: "not_started", due_date: daysFromNow(7), assigned_to_name: "Hanna Girma" },
  { id: "t3", engagement_id: "e2", engagement_title: "FY2025 Statutory Audit", title: "Obtain management representation letter", description: null, priority: "high", status: "waiting_for_client", due_date: daysFromNow(2), assigned_to_name: "Dawit Tesfaye" },
  { id: "t4", engagement_id: "e2", engagement_title: "FY2025 Statutory Audit", title: "Draft inventory finding memo", description: null, priority: "urgent", status: "waiting_for_review", due_date: daysFromNow(1), assigned_to_name: "Hanna Girma" },
  { id: "t5", engagement_id: "e3", engagement_title: "Tax Compliance Review", title: "Request prior-year tax returns", description: null, priority: "low", status: "completed", due_date: daysFromNow(-2), assigned_to_name: "Yonas Alemu" },
  { id: "t6", engagement_id: "e1", engagement_title: "FY2025 Statutory Audit", title: "Update planning memo for revised materiality", description: null, priority: "medium", status: "needs_changes", due_date: daysFromNow(4), assigned_to_name: "Yonas Alemu" },
];

export const documentRequests: DocumentRequest[] = [
  { id: "d1", engagement_id: "e1", title: "Bank statements — Q4 2025", description: null, due_date: daysFromNow(-3), status: "requested", file_count: "0", is_overdue: true },
  { id: "d2", engagement_id: "e1", title: "Fixed asset register", description: null, due_date: daysFromNow(5), status: "received", file_count: "1", is_overdue: false },
  { id: "d3", engagement_id: "e2", title: "Inventory count sheets", description: null, due_date: daysFromNow(-1), status: "partially_received", file_count: "2", is_overdue: true },
  { id: "d4", engagement_id: "e2", title: "Signed board minutes", description: null, due_date: daysFromNow(8), status: "requested", file_count: "0", is_overdue: false },
  { id: "d5", engagement_id: "e3", title: "Prior-year tax returns", description: null, due_date: daysFromNow(12), status: "approved", file_count: "3", is_overdue: false },
];

export const notifications: Notification[] = [
  { id: "n1", type: "review_requested", title: "Review requested: Revenue — cut-off testing", body: "Hanna Girma submitted a workpaper for your review.", entity_type: "workpaper", entity_id: "w3", read_at: null, created_at: daysFromNow(-1) },
  { id: "n2", type: "task_assigned", title: "New task assigned: Draft inventory finding memo", body: null, entity_type: "task", entity_id: "t4", read_at: null, created_at: daysFromNow(-1) },
  { id: "n3", type: "deadline_upcoming", title: "Merkato Retail engagement due in 6 days", body: null, entity_type: "engagement", entity_id: "e4", read_at: null, created_at: daysFromNow(-2) },
  { id: "n4", type: "task_completed", title: "Task completed: Request prior-year tax returns", body: "Yonas Alemu marked a task complete.", entity_type: "task", entity_id: "t5", read_at: daysFromNow(-2), created_at: daysFromNow(-2) },
];
