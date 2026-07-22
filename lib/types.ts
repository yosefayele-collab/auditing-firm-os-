export type Role =
  | "super_admin"
  | "partner"
  | "manager"
  | "senior_auditor"
  | "auditor"
  | "client";

export interface User {
  id: string;
  full_name: string;
  email: string;
  role: Role;
}

export interface AssignableUser {
  id: string;
  full_name: string;
  role: Role;
}

export interface DashboardStats {
  firmWide: boolean;
  activeEngagements: number;
  completedEngagements: number;
  pendingReviews: number;
  highRiskFindings: number;
  overdueRequests: number;
  openTasks: number;
  overdueTasks: number;
  unreadNotifications: number;
  upcomingDeadlines: {
    id: string;
    title: string;
    deadline: string;
    client_name: string;
  }[];
}

export interface Client {
  id: string;
  company_name: string;
  industry: string | null;
  tin: string | null;
  address: string | null;
  status: string;
  assigned_partner_name: string | null;
  assigned_manager_name: string | null;
  active_engagements_count: string;
}

export interface Engagement {
  id: string;
  client_id: string;
  client_name: string;
  title: string;
  phase: string;
  risk_level: string;
  deadline: string | null;
  completion_percentage: number;
  status: string;
}

export type WorkpaperStatus =
  | "draft"
  | "submitted"
  | "in_review"
  | "needs_changes"
  | "reviewed"
  | "approved";

export interface Workpaper {
  id: string;
  engagement_id: string;
  section_id: string | null;
  section_name: string | null;
  title: string;
  content: Record<string, unknown>;
  status: WorkpaperStatus;
  prepared_by_name: string | null;
  reviewed_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReviewLogEntry {
  id: string;
  from_status: string | null;
  to_status: string;
  actor_name: string | null;
  note: string | null;
  created_at: string;
}

export interface Comment {
  id: string;
  author_name: string | null;
  body: string;
  created_at: string;
}

export interface Finding {
  id: string;
  engagement_id: string;
  engagement_title: string;
  title: string;
  description: string | null;
  severity: "low" | "medium" | "high" | "critical";
  recommendation: string | null;
  management_response: string | null;
  resolution: string | null;
  status: string;
  assigned_to_name: string | null;
}

export interface Task {
  id: string;
  engagement_id: string | null;
  engagement_title: string | null;
  title: string;
  description: string | null;
  priority: "low" | "medium" | "high" | "urgent";
  status: string;
  due_date: string | null;
  assigned_to_name: string | null;
}

export interface DocumentRequest {
  id: string;
  engagement_id: string;
  title: string;
  description: string | null;
  due_date: string | null;
  status: string;
  file_count: string;
  is_overdue: boolean;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  entity_type: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
}
