// What each role can see and do. Drives nav, buttons, and data scope so the
// roles genuinely diverge instead of everyone seeing the same screens.

export type Role = "partner" | "manager" | "senior_auditor" | "auditor";

export interface Permissions {
  label: string;
  summary: string;
  // Data scope
  firmWideView: boolean;        // sees all engagements/tasks vs only their own
  // Creating things
  canCreateClient: boolean;
  canCreateEngagement: boolean;
  canCreateWorkpaper: boolean;
  canCreateFinding: boolean;
  canCreateTask: boolean;       // i.e. assign work to others
  canCreateDocRequest: boolean;
  // Review chain
  canReview: boolean;           // move submitted -> in_review -> reviewed
  canApprove: boolean;          // final partner sign-off
  canRespondToFindings: boolean;
  // Navigation
  nav: string[];
}

const ALL_NAV = [
  "/dashboard", "/engagements", "/clients", "/workpapers",
  "/findings", "/tasks", "/documents", "/reports",
];

export const PERMISSIONS: Record<Role, Permissions> = {
  partner: {
    label: "Partner",
    summary: "Firm-wide oversight and final sign-off. Only you can approve a workpaper.",
    firmWideView: true,
    canCreateClient: true,
    canCreateEngagement: true,
    canCreateWorkpaper: true,
    canCreateFinding: true,
    canCreateTask: true,
    canCreateDocRequest: true,
    canReview: true,
    canApprove: true,
    canRespondToFindings: true,
    nav: ALL_NAV,
  },
  manager: {
    label: "Audit Manager",
    summary: "You assign work, review workpapers, and send them up to the partner — but you can't give final approval.",
    firmWideView: true,
    canCreateClient: true,
    canCreateEngagement: true,
    canCreateWorkpaper: true,
    canCreateFinding: true,
    canCreateTask: true,
    canCreateDocRequest: true,
    canReview: true,
    canApprove: false,
    canRespondToFindings: true,
    nav: ALL_NAV,
  },
  senior_auditor: {
    label: "Senior Auditor",
    summary: "You prepare workpapers and raise findings on your engagements. Review and approval sit with the manager and partner.",
    firmWideView: false,
    canCreateClient: false,
    canCreateEngagement: false,
    canCreateWorkpaper: true,
    canCreateFinding: true,
    canCreateTask: false,
    canCreateDocRequest: true,
    canReview: false,
    canApprove: false,
    canRespondToFindings: false,
    nav: ["/dashboard", "/engagements", "/workpapers", "/findings", "/tasks", "/documents"],
  },
  auditor: {
    label: "Auditor",
    summary: "You prepare workpapers and complete assigned tasks. You submit work for review — you can't review or approve it yourself.",
    firmWideView: false,
    canCreateClient: false,
    canCreateEngagement: false,
    canCreateWorkpaper: true,
    canCreateFinding: false,
    canCreateTask: false,
    canCreateDocRequest: false,
    canReview: false,
    canApprove: false,
    canRespondToFindings: false,
    nav: ["/dashboard", "/engagements", "/workpapers", "/tasks", "/documents"],
  },
};

export function permsFor(role: string): Permissions {
  return PERMISSIONS[role as Role] || PERMISSIONS.auditor;
}
