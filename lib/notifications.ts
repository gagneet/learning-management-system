// @featuretrace:notifications — Notification templates (client-safe): title, message, in-app link and priority per type.
// Layer: domain
// Data flow: lib/notifications-db.ts notify / notifyAll → createNotification(type, userId, data) → prisma.notification rows (global templates)
// Related: lib/notifications-db.ts (the only writer)
//          scripts/remindUnresolvedSessions.ts (WF-5: SESSION_UNRESOLVED, SESSIONS_UNRESOLVED_CENTRE)
//          lib/curriculum/lesson-suggestions.ts (LP-15: LESSON_SUGGESTION_RECEIVED, LESSON_SUGGESTION_DECIDED)
//          lib/help-requests-db.ts (NOT-10: HELP_REQUEST raised and settled)
//          lib/rewards/redemptions.ts (AUD-ui-2: REDEMPTION_WAITING, REDEMPTION_DECIDED, CHILD_REDEMPTION_DECIDED)
// Tests: tests/api/notifications-helper.test.ts
//        tests/api/unresolved-sessions-job.test.ts
/** Types with a sender. Add a type together with its first sender (NOT-1); write rows only through lib/notifications-db.ts. */

export type NotificationType =
  | 'HELP_REQUEST'
  | 'ACHIEVEMENT_EARNED'
  // R2-6: a child earned a badge (parent told)
  | 'CHILD_BADGE_EARNED'
  // WF-14: a parent takes back an absence (tutor told); asks about a session (tutor told); a reply on a ticket (asker told)
  | 'ABSENCE_WITHDRAWN'
  | 'TICKET_ASKED'
  | 'TICKET_REPLY'
  // Phase 4 — Assessment Engine
  | 'ASSESSMENT_READY_FOR_PROMOTION'
  | 'ASSESSMENT_LESSON_SUBMITTED'
  | 'ASSESSMENT_PROMOTED'
  // Parent reports an absence (tutor is told)
  | 'ABSENCE_REPORTED'
  // WF-14b: a parent says the child will be late or join online (or takes that back)
  | 'ATTENDANCE_NOTICE'
  // WF-3f: a session report is released to the family
  | 'SESSION_REPORT_READY'
  // WF-5: a session nobody started (daily: the tutor; after 24 h: the centre's admins and supervisors)
  | 'SESSION_UNRESOLVED'
  | 'SESSIONS_UNRESOLVED_CENTRE'
  // LP-15: a tutor suggests a lesson change (its deciders told); it is accepted or declined (the tutor told)
  | 'LESSON_SUGGESTION_RECEIVED'
  | 'LESSON_SUGGESTION_DECIDED'
  // AUD-ui-2: a student chose a prize (the centre's deciders told; settled on the decision); it was handed out or turned down (student and parent told)
  | 'REDEMPTION_WAITING'
  | 'REDEMPTION_DECIDED'
  | 'CHILD_REDEMPTION_DECIDED'
  // AUD-security-10: the super admin issued a set-password link for this person (they are told in the app)
  | 'PASSWORD_RESET_ISSUED'
  // AUD-ui-1: a tutor sets homework (each student told once, however many exercises)
  | 'HOMEWORK_ASSIGNED'
  // NOT-11: the same homework, one notice per child to the child's parent (informational)
  | 'CHILD_HOMEWORK_ASSIGNED'
  // AUD-ui-6: a tutor sets this week's group goal for a class (each active student told once; not on an edit)
  | 'GROUP_GOAL_SET';

/**
 * NOT-10: notices that ask the reader to do something and are marked read for everyone told once the item is dealt with
 * (`settleNotifications` in lib/notifications-db.ts). Every other type is information: it stays until the reader opens or
 * clears it. The full list, actionable or informational, is in tasks/notifications/README.md.
 */
export const SETTLED_TYPES = ['HELP_REQUEST', 'LESSON_SUGGESTION_RECEIVED', 'SESSION_UNRESOLVED', 'REDEMPTION_WAITING'] as const satisfies readonly NotificationType[];
export type SettledType = (typeof SETTLED_TYPES)[number];

export interface Notification {
  id: string;
  type: NotificationType;
  userId: string;
  title: string;
  message: string;
  link?: string;
  read: boolean;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  createdAt: Date;
  data?: NotificationData;
  /** NOT-10: set when the item it asked about was dealt with (SETTLED_TYPES only). */
  settledAt?: Date | string | null;
}

/** Values interpolated into notification text and links. */
export type NotificationData = Record<string, string | number | boolean | null | undefined>;

export interface NotificationTemplate {
  type: NotificationType;
  title: string;
  getMessage: (data: NotificationData) => string;
  /** In-app path for the reader's role: every notification leads to the thing it is about. */
  getLink: (data: NotificationData) => string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

/** An in-app path: starts with one "/" (never "//" or a scheme). */
function inApp(path: unknown): path is string {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//');
}

export const NOTIFICATION_TEMPLATES: Record<NotificationType, NotificationTemplate> = {
  HELP_REQUEST: {
    type: 'HELP_REQUEST',
    title: 'Help requested',
    getMessage: (data) => `${data.studentName} needs help${data.sessionTitle ? ` in ${data.sessionTitle}` : ""}.`,
    getLink: (data) => `/dashboard/tutor/help/${data.helpRequestId}`,
    priority: 'URGENT',
  },
  ACHIEVEMENT_EARNED: {
    type: 'ACHIEVEMENT_EARNED',
    title: 'Badge earned',
    getMessage: (data) => `You earned the "${data.badgeName}" badge.`,
    getLink: () => `/dashboard/student/gamification`,
    priority: 'LOW',
  },
  CHILD_BADGE_EARNED: {
    type: 'CHILD_BADGE_EARNED',
    title: 'Badge earned',
    getMessage: (data) => `${data.studentName} earned the "${data.badgeName}" badge.`,
    getLink: () => `/dashboard/parent`,
    priority: 'LOW',
  },
  ABSENCE_WITHDRAWN: {
    type: 'ABSENCE_WITHDRAWN',
    title: 'Coming after all',
    getMessage: (data) => `${data.studentName}'s parent says they can come to "${data.sessionTitle}" on ${data.sessionDate} after all.`,
    getLink: (data) => `/dashboard/tutor/sessions/${data.sessionId}`,
    priority: 'MEDIUM',
  },
  TICKET_ASKED: {
    type: 'TICKET_ASKED',
    title: 'Question from a parent',
    getMessage: (data) => `${data.parentName} asked about ${data.studentName}'s session "${data.sessionTitle}" on ${data.sessionDate}.`,
    getLink: (data) => `/dashboard/tutor/tickets/${data.ticketId}`,
    priority: 'MEDIUM',
  },
  TICKET_REPLY: {
    type: 'TICKET_REPLY',
    title: 'Reply to your question',
    getMessage: (data) => `${data.replierName} replied to "${data.subject}".`,
    // basePath is the asker's own tickets page; anything not in-app falls back to the staff list.
    getLink: (data) => `${inApp(data.basePath) ? data.basePath : '/dashboard/supervisor/tickets'}/${data.ticketId}`,
    priority: 'MEDIUM',
  },
  // Phase 4 — Assessment Engine
  ASSESSMENT_READY_FOR_PROMOTION: {
    type: 'ASSESSMENT_READY_FOR_PROMOTION',
    title: 'Ready for the promotion test',
    getMessage: (data) =>
      `${data.studentName} has completed all lessons in ${data.subject} (${data.levelLabel}) and is ready for a promotion test.`,
    getLink: (data) =>
      `/dashboard/tutor/students/${data.studentId}/promote?subject=${data.subject}`,
    priority: 'HIGH',
  },
  ASSESSMENT_LESSON_SUBMITTED: {
    type: 'ASSESSMENT_LESSON_SUBMITTED',
    title: 'Lesson to mark',
    getMessage: (data) =>
      `${data.studentName} submitted "${data.lessonTitle}" (${data.subject} Lesson ${data.lessonNumber}) for marking.`,
    getLink: (data) =>
      `/dashboard/tutor/students/${data.studentId}/assessment`,
    priority: 'MEDIUM',
  },
  ASSESSMENT_PROMOTED: {
    type: 'ASSESSMENT_PROMOTED',
    title: 'Moved up a level',
    getMessage: (data) =>
      `You moved up in ${data.subject}, from ${data.fromLevel} to ${data.toLevel}.`,
    getLink: () => `/dashboard/student/assessment`,
    priority: 'HIGH',
  },
  ABSENCE_REPORTED: {
    type: 'ABSENCE_REPORTED',
    title: 'Absence reported',
    getMessage: (data) =>
      `${data.studentName}'s parent reported them absent from "${data.sessionTitle}" on ${data.sessionDate}${data.reason ? `: ${data.reason}` : "."}`,
    getLink: (data) => `/dashboard/tutor/sessions/${data.sessionId}`,
    priority: 'MEDIUM',
  },
  ATTENDANCE_NOTICE: {
    type: 'ATTENDANCE_NOTICE',
    title: 'Message about attendance',
    getMessage: (data) => `${data.studentName}'s parent says they ${data.what} "${data.sessionTitle}" on ${data.sessionDate}${data.reason ? `: ${data.reason}` : "."}`,
    getLink: (data) => `/dashboard/tutor/sessions/${data.sessionId}`,
    priority: 'MEDIUM',
  },
  SESSION_REPORT_READY: {
    type: 'SESSION_REPORT_READY',
    title: 'Session report ready',
    getMessage: (data) => `${data.studentName}'s report for "${data.sessionTitle}" on ${data.sessionDate} is ready to read.`,
    getLink: (data) => `/dashboard/parent/reports/${data.reportId}`,
    priority: 'MEDIUM',
  },
  SESSION_UNRESOLVED: {
    type: 'SESSION_UNRESOLVED',
    title: 'Session not started',
    getMessage: (data) =>
      `"${data.sessionTitle}" on ${data.sessionDate} was never started. Did it run? Say so on the session page, so the register, parents and catch-ups can move on.`,
    getLink: (data) => `/dashboard/tutor/sessions/${data.sessionId}`,
    priority: 'HIGH',
  },
  SESSIONS_UNRESOLVED_CENTRE: {
    type: 'SESSIONS_UNRESOLVED_CENTRE',
    title: 'Sessions not resolved',
    getMessage: (data) =>
      `${data.count} session${data.count === 1 ? "" : "s"} ended more than a day ago without being started, and nobody has said whether ${data.count === 1 ? "it" : "they"} ran. They are listed on Today in the centre.`,
    getLink: () => "/dashboard/supervisor/today",
    priority: 'HIGH',
  },
  LESSON_SUGGESTION_RECEIVED: {
    type: 'LESSON_SUGGESTION_RECEIVED',
    title: 'Lesson change suggested',
    getMessage: (data) => `${data.tutorName} suggested a change to "${data.lessonTitle}".`,
    getLink: (data) => `/dashboard/supervisor/governance/approvals?type=LESSON_SUGGESTION&id=${data.approvalId}`,
    priority: 'MEDIUM',
  },
  LESSON_SUGGESTION_DECIDED: {
    type: 'LESSON_SUGGESTION_DECIDED',
    title: 'Lesson suggestion decided',
    getMessage: (data) => `${data.deciderName} ${data.decision} your change to "${data.lessonTitle}"${data.comment ? `: ${data.comment}` : "."}`,
    getLink: (data) => `/dashboard/tutor/suggestions#${data.approvalId}`,
    priority: 'MEDIUM',
  },
  REDEMPTION_WAITING: {
    type: 'REDEMPTION_WAITING',
    title: 'Prize to hand out',
    getMessage: (data) => `${data.studentName} chose "${data.awardName}" for ${data.points} Mastery points.`,
    getLink: (data) => (data.tutor ? '/dashboard/tutor/rewards' : '/dashboard/supervisor/rewards'),
    priority: 'MEDIUM',
  },
  REDEMPTION_DECIDED: {
    type: 'REDEMPTION_DECIDED',
    title: 'About your prize',
    getMessage: (data) =>
      data.decision === 'FULFILLED'
        ? `"${data.awardName}" is yours. Enjoy it!`
        : `"${data.awardName}" was not approved: ${data.reason} Your ${data.points} Mastery points are back.`,
    getLink: () => '/dashboard/student/awards',
    priority: 'LOW',
  },
  CHILD_REDEMPTION_DECIDED: {
    type: 'CHILD_REDEMPTION_DECIDED',
    title: 'About a prize',
    getMessage: (data) =>
      data.decision === 'FULFILLED'
        ? `${data.studentName} was given "${data.awardName}" for ${data.points} Mastery points.`
        : `${data.studentName}'s prize "${data.awardName}" was not approved: ${data.reason} The ${data.points} Mastery points are back.`,
    getLink: () => '/dashboard/parent',
    priority: 'LOW',
  },
  PASSWORD_RESET_ISSUED: {
    type: 'PASSWORD_RESET_ISSUED',
    title: 'Password reset issued',
    getMessage: () =>
      "The platform administrator issued a link to set a new password for your account. Your password works until the link is used. If you didn't ask for this, tell your centre.",
    getLink: () => "/dashboard/profile",
    priority: 'HIGH',
  },
  HOMEWORK_ASSIGNED: {
    type: 'HOMEWORK_ASSIGNED',
    title: 'New homework',
    getMessage: (data) =>
      `${data.tutorName} set "${data.exerciseTitle}"${Number(data.more) > 0 ? ` and ${data.more} more` : ""}. It's due ${data.due}.`,
    getLink: () => "/dashboard/student/homework",
    priority: 'MEDIUM',
  },
  // Parents have no homework page yet: the dashboard shows the term's homework count for the chosen child.
  CHILD_HOMEWORK_ASSIGNED: {
    type: 'CHILD_HOMEWORK_ASSIGNED',
    title: 'Homework set',
    getMessage: (data) =>
      `${data.tutorName} set "${data.exerciseTitle}"${Number(data.more) > 0 ? ` and ${data.more} more` : ""} for ${data.studentName}. It's due ${data.due}.`,
    getLink: () => "/dashboard/parent",
    priority: 'LOW',
  },
  GROUP_GOAL_SET: {
    type: 'GROUP_GOAL_SET',
    title: 'A goal for your group',
    getMessage: (data) => `${data.tutorName} set this week's goal for ${data.className}: "${data.title}" (${data.target} lessons mastered together).`,
    getLink: () => "/dashboard/student",
    priority: 'LOW',
  },
};

/**
 * Create a notification from a template
 */
/** A notification row before it is written (no id or createdAt yet). */
export type NotificationRow = Omit<Notification, 'id' | 'createdAt'>;

export function createNotification(
  type: NotificationType,
  userId: string,
  data: NotificationData
): NotificationRow {
  const template = NOTIFICATION_TEMPLATES[type];

  return {
    type,
    userId,
    title: template.title,
    message: template.getMessage(data),
    link: template.getLink(data),
    read: false,
    priority: template.priority,
    data,
  };
}

/** NOT-2: the word shown beside an urgent notice (colour is never the only signal); none for LOW and MEDIUM. */
export function severityWord(priority: Notification['priority']): string | null {
  return priority === 'URGENT' ? 'Urgent' : priority === 'HIGH' ? 'Soon' : null;
}

/** What the bell's live region says when the unread count rises between polls; nothing on first load (prev null) or a fall. */
export function newArrivalsText(prev: number | null, next: number | null): string {
  if (prev === null || next === null || next <= prev) return '';
  const n = next - prev;
  return `${n} new notification${n === 1 ? '' : 's'}`;
}
