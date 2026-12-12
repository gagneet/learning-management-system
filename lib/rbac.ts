/**
 * Role-Based Access Control (RBAC) Helper
 * 
 * Provides utilities to check user permissions based on their role.
 * All API endpoints should use these helpers to enforce authorization.
 */

import { Role } from "@prisma/client";

interface Session {
  user: {
    id: string;
    role: string;
    centerId: string;  // Match NextAuth session spelling
  };
}

/**
 * Permission definitions for different actions
 * Format: "domain:resource:action"
 * Every key here must be checked by a route or page (tests/api/guard-stack.test.ts): a key nobody checks reads like
 * policy but enforces nothing (AUD-simplify-6). The class keys hold exactly the roles the class routes allowed.
 */
export const Permissions = {
  // Governance
  AUDIT_VIEW: "governance:audit:view",
  APPROVAL_VIEW: "governance:approval:view",
  APPROVAL_APPROVE: "governance:approval:approve",
  APPROVAL_REJECT: "governance:approval:reject",

  // Centre configuration (group size, lesson length)
  CENTRE_SETTINGS_MANAGE: "centre:settings:manage",
  // WF-3: the centre's reopen window and wrap-up expiry (centre admins and supervisors; never above the organisation's)
  SESSION_CLOSE_SETTINGS_MANAGE: "centre:settings:session_close",
  // AUD-logic-3: may tutors read every student in the centre, or only their own? (centre admins and supervisors)
  TUTOR_STUDENT_SCOPE_MANAGE: "centre:settings:tutor_student_scope",

  // Academic - Classes
  CLASS_CREATE: "academic:class:create", // centre admins (supervisors could call the API but had no screen: AUD-simplify-6)
  CLASS_UPDATE: "academic:class:update", // centre admins: details and the weekly schedule
  CLASS_MANAGE_MEMBERS: "academic:class:manage_members", // centre admins

  // Academic - Sessions
  SESSION_CREATE: "academic:session:create",
  SESSION_VIEW: "academic:session:view",
  SESSION_MANAGE_STUDENTS: "academic:session:manage_students", // NEW: Manage student enrollments

  // Academic - Homework (AUD-ui-1): set homework and change or grade it (centre staff; a tutor only for their own students)
  HOMEWORK_MANAGE: "academic:homework:manage",

  // Academic - Attendance
  ATTENDANCE_MARK: "academic:attendance:mark",

  // Operations - Tickets
  TICKET_CREATE: "operations:ticket:create",
  TICKET_VIEW_ALL: "operations:ticket:view_all",
  TICKET_VIEW_OWN: "operations:ticket:view_own",

  // Assessor marking queue (redesign Phase 5)
  MARKING_QUEUE_VIEW: "academic:marking_queue:view",
  MARK_RELEASE: "academic:mark:release",
  MARK_MODERATE: "academic:mark:moderate",
  TICKET_ASSIGN: "operations:ticket:assign",
  TICKET_UPDATE: "operations:ticket:update",
  TICKET_CLOSE: "operations:ticket:close",

  // Tuition Assessment System (Phase 2)
  ASSESSMENT_LEVEL_MANAGE: "tuition:assessment_level:manage",  // Manage age levels & content
  STUDENT_PLACEMENT_CREATE: "tuition:placement:create",         // Place/update student level
  STUDENT_PLACEMENT_VIEW: "tuition:placement:view",             // View placements
  STUDENT_PLACEMENT_VIEW_OWN: "tuition:placement:view_own",     // Student/parent view own
  LESSON_GRADE: "tuition:lesson:grade",                         // Mark/grade lessons
  PROMOTION_TEST_CREATE: "tuition:promotion_test:create",       // Create promotion tests
  ASSESSMENT_GRID_VIEW: "tuition:assessment_grid:view",         // View assessment grid

  // Finance
  FINANCE_FEE_PLAN_CREATE: "finance:fee_plan:create",
  FINANCE_FEE_PLAN_VIEW: "finance:fee_plan:view",
  FINANCE_INVOICE_CREATE: "finance:invoice:create",
  FINANCE_INVOICE_VIEW_ALL: "finance:invoice:view_all",
  FINANCE_INVOICE_VIEW_OWN: "finance:invoice:view_own",
  FINANCE_PAYMENT_CREATE: "finance:payment:create",
  FINANCE_PAYMENT_VIEW: "finance:payment:view",
  FINANCE_REFUND_REQUEST: "finance:refund:request",
  FINANCE_REFUND_APPROVE: "finance:refund:approve",
  FINANCE_REFUND_VIEW: "finance:refund:view",

  // Rewards (AUD-ui-2): a student spends points on a centre prize; the front desk hands it out or turns it down
  REWARD_REDEEM: "gamification:redemption:create",
  REWARD_REDEMPTION_DECIDE: "gamification:redemption:decide",
  // AUD-ui-3: add, edit, archive the centre's prizes (centre admins and supervisors; tutors don't set prices)
  REWARD_CATALOGUE_MANAGE: "gamification:award:manage",
  // AUD-ui-6: this week's shared goal for a class (centre leaders any class in the centre; a tutor only their own)
  GROUP_GOAL_SET: "gamification:group_goal:set",
} as const;

/**
 * Role permission matrix
 * Defines which roles have which permissions
 */
const RolePermissions: Record<Role, string[]> = {
  SUPER_ADMIN: Object.values(Permissions), // All permissions

  CENTER_ADMIN: [
    // Marking oversight: see the assessor queue, release and moderate marks
    Permissions.MARKING_QUEUE_VIEW,
    Permissions.MARK_RELEASE,
    Permissions.MARK_MODERATE,
    Permissions.CENTRE_SETTINGS_MANAGE,
    Permissions.SESSION_CLOSE_SETTINGS_MANAGE,
    Permissions.TUTOR_STUDENT_SCOPE_MANAGE,
    // Governance
    Permissions.AUDIT_VIEW,
    Permissions.APPROVAL_VIEW,
    Permissions.APPROVAL_APPROVE,
    Permissions.APPROVAL_REJECT,
    // Academic
    Permissions.CLASS_CREATE,
    Permissions.CLASS_UPDATE,
    Permissions.CLASS_MANAGE_MEMBERS,
    Permissions.SESSION_CREATE,
    Permissions.SESSION_VIEW,
    Permissions.SESSION_MANAGE_STUDENTS,
    Permissions.HOMEWORK_MANAGE,
    Permissions.GROUP_GOAL_SET,
    Permissions.ATTENDANCE_MARK,
    // Tuition Assessment
    Permissions.ASSESSMENT_LEVEL_MANAGE,
    Permissions.STUDENT_PLACEMENT_CREATE,
    Permissions.STUDENT_PLACEMENT_VIEW,
    Permissions.LESSON_GRADE,
    Permissions.PROMOTION_TEST_CREATE,
    Permissions.ASSESSMENT_GRID_VIEW,
    // Operations
    Permissions.TICKET_CREATE,
    Permissions.TICKET_VIEW_ALL,
    Permissions.TICKET_ASSIGN,
    Permissions.TICKET_UPDATE,
    Permissions.TICKET_CLOSE,
    // Finance
    Permissions.FINANCE_FEE_PLAN_CREATE,
    Permissions.FINANCE_FEE_PLAN_VIEW,
    Permissions.FINANCE_INVOICE_CREATE,
    Permissions.FINANCE_INVOICE_VIEW_ALL,
    Permissions.FINANCE_PAYMENT_CREATE,
    Permissions.FINANCE_PAYMENT_VIEW,
    Permissions.FINANCE_REFUND_REQUEST,
    // OPS-13: decides refunds too (never their own request: the routes refuse it).
    Permissions.FINANCE_REFUND_APPROVE,
    Permissions.FINANCE_REFUND_VIEW,
    // Rewards: redeem for a student at the desk, hand prizes out or turn them down
    Permissions.REWARD_REDEEM,
    Permissions.REWARD_REDEMPTION_DECIDE,
    Permissions.REWARD_CATALOGUE_MANAGE,
  ],

  CENTER_SUPERVISOR: [
    // Marking oversight: see the assessor queue, release and moderate marks
    Permissions.MARKING_QUEUE_VIEW,
    Permissions.MARK_RELEASE,
    Permissions.MARK_MODERATE,
    Permissions.SESSION_CLOSE_SETTINGS_MANAGE,
    Permissions.TUTOR_STUDENT_SCOPE_MANAGE,
    // Governance
    Permissions.AUDIT_VIEW,
    Permissions.APPROVAL_VIEW,
    Permissions.APPROVAL_APPROVE,
    // Academic
    Permissions.SESSION_CREATE,
    Permissions.SESSION_VIEW,
    Permissions.SESSION_MANAGE_STUDENTS,
    Permissions.HOMEWORK_MANAGE,
    Permissions.GROUP_GOAL_SET,
    Permissions.ATTENDANCE_MARK,
    // Tuition Assessment
    Permissions.ASSESSMENT_LEVEL_MANAGE,
    Permissions.STUDENT_PLACEMENT_CREATE,
    Permissions.STUDENT_PLACEMENT_VIEW,
    Permissions.LESSON_GRADE,
    Permissions.PROMOTION_TEST_CREATE,
    Permissions.ASSESSMENT_GRID_VIEW,
    // Operations
    Permissions.TICKET_CREATE,
    Permissions.TICKET_VIEW_ALL,
    Permissions.TICKET_ASSIGN,
    Permissions.TICKET_UPDATE,
    Permissions.TICKET_CLOSE,
    // Rewards: hand prizes out or turn them down
    Permissions.REWARD_REDEMPTION_DECIDE,
    Permissions.REWARD_CATALOGUE_MANAGE,
  ],

  FINANCE_ADMIN: [
    // Governance
    Permissions.AUDIT_VIEW,
    Permissions.APPROVAL_VIEW,
    Permissions.APPROVAL_APPROVE, // For finance-related approvals
    // Finance
    Permissions.FINANCE_FEE_PLAN_CREATE,
    Permissions.FINANCE_FEE_PLAN_VIEW,
    Permissions.FINANCE_INVOICE_CREATE,
    Permissions.FINANCE_INVOICE_VIEW_ALL,
    Permissions.FINANCE_PAYMENT_CREATE,
    Permissions.FINANCE_PAYMENT_VIEW,
    Permissions.FINANCE_REFUND_REQUEST,
    Permissions.FINANCE_REFUND_APPROVE,
    Permissions.FINANCE_REFUND_VIEW,
    // Operations
    Permissions.TICKET_CREATE,
    Permissions.TICKET_VIEW_OWN,
  ],

  TEACHER: [
    // Academic
    Permissions.SESSION_CREATE,
    Permissions.SESSION_VIEW,
    Permissions.SESSION_MANAGE_STUDENTS,
    Permissions.HOMEWORK_MANAGE,
    Permissions.GROUP_GOAL_SET,
    Permissions.ATTENDANCE_MARK,
    // Tuition Assessment
    Permissions.STUDENT_PLACEMENT_CREATE,
    Permissions.STUDENT_PLACEMENT_VIEW,
    Permissions.LESSON_GRADE,
    Permissions.PROMOTION_TEST_CREATE,
    Permissions.ASSESSMENT_GRID_VIEW,
    // Operations
    Permissions.TICKET_CREATE,
    Permissions.TICKET_VIEW_OWN,
    // AUD-ui-2b (owner, 2026-12-11): tutors hand prizes out or turn them down too (any student in the centre, see redemptionWhere)
    Permissions.REWARD_REDEMPTION_DECIDE,
  ],

  // Marks queued work against rubrics; no classes, sessions, money or user admin.
  ASSESSOR: [
    Permissions.MARKING_QUEUE_VIEW,
    Permissions.MARK_RELEASE,
    Permissions.MARK_MODERATE,
    Permissions.LESSON_GRADE,
    Permissions.STUDENT_PLACEMENT_VIEW,
    Permissions.TICKET_CREATE,
    Permissions.TICKET_VIEW_OWN,
  ],

  PARENT: [
    // Tuition Assessment - view children's progress
    Permissions.STUDENT_PLACEMENT_VIEW_OWN,
    // Finance - View children's invoices
    Permissions.FINANCE_INVOICE_VIEW_OWN,
    // Operations
    Permissions.TICKET_CREATE,
    Permissions.TICKET_VIEW_OWN,
  ],

  STUDENT: [
    // Tuition Assessment - view own progress
    Permissions.STUDENT_PLACEMENT_VIEW_OWN,
    // Finance - View own invoices
    Permissions.FINANCE_INVOICE_VIEW_OWN,
    // Operations
    Permissions.TICKET_CREATE,
    Permissions.TICKET_VIEW_OWN,
    // Rewards: spend own points on a prize
    Permissions.REWARD_REDEEM,
  ],
};

/** Roles granted a permission (SUPER_ADMIN included: it holds every permission). For "who to tell" queries. */
export function rolesWith(permission: string): Role[] {
  return (Object.keys(RolePermissions) as Role[]).filter((r) => RolePermissions[r].includes(permission));
}

/**
 * Check if a user has a specific permission
 */
export function hasPermission(session: Session | null, permission: string): boolean {
  if (!session?.user?.role) {
    return false;
  }

  const role = session.user.role as Role;
  const permissions = RolePermissions[role];

  return permissions?.includes(permission) || false;
}

/**
 * Check if a user has ANY of the specified permissions
 */
export function hasAnyPermission(session: Session | null, permissions: string[]): boolean {
  return permissions.some((permission) => hasPermission(session, permission));
}

/**
 * Check if a user has ANY of the specified roles
 */
export function hasAnyRole(session: Session | null, roles: Role[]): boolean {
  if (!session?.user?.role) {
    return false;
  }
  return roles.includes(session.user.role as Role);
}

/**
 * Helper to determine if user is admin (can manage centre)
 */
export function isAdmin(session: Session | null): boolean {
  return hasAnyRole(session, ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"]);
}

