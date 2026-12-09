// @featuretrace:todays-sessions — Notification templates; WF-5 adds SESSION_UNRESOLVED (tutor) and SESSIONS_UNRESOLVED_CENTRE (leaders after 24 h).
// Layer: domain
// Data flow: callers (routes, scheduled jobs) → createNotification(type, userId, data) → prisma.notification rows (global templates)
// Related: scripts/remindUnresolvedSessions.ts
// Tests: tests/api/unresolved-sessions-job.test.ts
/**
 * Notification System
 *
 * Handles real-time notifications for:
 * - Help requests (students → tutors)
 * - Homework submissions (students → tutors)
 * - Achievements earned (system → students)
 * - Session updates (system → all)
 * - Parent messages (tutors → parents)
 */

export type NotificationType =
  | 'HELP_REQUEST'
  | 'HOMEWORK_SUBMITTED'
  | 'HOMEWORK_GRADED'
  | 'ACHIEVEMENT_EARNED'
  // R2-6: a child earned a badge (parent told)
  | 'CHILD_BADGE_EARNED'
  | 'SESSION_STARTING'
  | 'SESSION_CANCELLED'
  | 'PARENT_MESSAGE'
  // WF-14: a parent takes back an absence (tutor told); asks about a session (tutor told); a reply on a ticket (asker told)
  | 'ABSENCE_WITHDRAWN'
  | 'TICKET_ASKED'
  | 'TICKET_REPLY'
  | 'TUTOR_NOTE'
  | 'GOAL_ACHIEVED'
  | 'AWARD_REDEEMED'
  | 'AWARD_FULFILLED'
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
  | 'SESSIONS_UNRESOLVED_CENTRE';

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
}

/** Values interpolated into notification text and links. */
export type NotificationData = Record<string, string | number | boolean | null | undefined>;

export interface NotificationTemplate {
  type: NotificationType;
  title: string;
  getMessage: (data: NotificationData) => string;
  getLink?: (data: NotificationData) => string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
}

export const NOTIFICATION_TEMPLATES: Record<NotificationType, NotificationTemplate> = {
  HELP_REQUEST: {
    type: 'HELP_REQUEST',
    title: '🆘 Help Request',
    getMessage: (data) => `${data.studentName} needs help${data.sessionTitle ? ` in ${data.sessionTitle}` : ""}`,
    getLink: (data) => `/dashboard/tutor/help/${data.helpRequestId}`,
    priority: 'URGENT',
  },
  HOMEWORK_SUBMITTED: {
    type: 'HOMEWORK_SUBMITTED',
    title: '📝 Homework Submitted',
    getMessage: (data) => `${data.studentName} submitted homework for ${data.courseTitle}`,
    getLink: (data) => `/dashboard/tutor/marking`,
    priority: 'MEDIUM',
  },
  HOMEWORK_GRADED: {
    type: 'HOMEWORK_GRADED',
    title: '✅ Homework Graded',
    getMessage: (data) => `Your homework for ${data.courseTitle} has been graded: ${data.score}/${data.maxScore}`,
    getLink: (data) => `/dashboard/student/homework`,
    priority: 'MEDIUM',
  },
  ACHIEVEMENT_EARNED: {
    type: 'ACHIEVEMENT_EARNED',
    title: '🏆 Achievement Unlocked!',
    getMessage: (data) => `Congratulations! You earned "${data.badgeName}"`,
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
  SESSION_STARTING: {
    type: 'SESSION_STARTING',
    title: '🔔 Session Starting',
    getMessage: (data) => `Your session "${data.sessionTitle}" starts in ${data.minutesUntil} minutes`,
    getLink: (data) => `/dashboard/tutor/sessions/${data.sessionId}`,
    priority: 'HIGH',
  },
  SESSION_CANCELLED: {
    type: 'SESSION_CANCELLED',
    title: '❌ Session Cancelled',
    getMessage: (data) => `Session "${data.sessionTitle}" on ${data.sessionDate} has been cancelled`,
    priority: 'HIGH',
  },
  PARENT_MESSAGE: {
    type: 'PARENT_MESSAGE',
    title: '💬 Message from Tutor',
    getMessage: (data) => `${data.tutorName} sent you a message about ${data.studentName}`,
    getLink: () => `/dashboard/parent`,
    priority: 'MEDIUM',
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
    getLink: (data) => `${data.basePath}/${data.ticketId}`,
    priority: 'MEDIUM',
  },
  TUTOR_NOTE: {
    type: 'TUTOR_NOTE',
    title: '📋 New Note',
    getMessage: (data) => `${data.tutorName} added a note for ${data.studentName}`,
    getLink: (data) => `/dashboard/tutor/students/${data.studentId}`,
    priority: 'LOW',
  },
  GOAL_ACHIEVED: {
    type: 'GOAL_ACHIEVED',
    title: '🎯 Goal Achieved!',
    getMessage: (data) => `Congratulations! You achieved your goal: ${data.goalText}`,
    getLink: () => `/dashboard/student/goals`,
    priority: 'MEDIUM',
  },
  AWARD_REDEEMED: {
    type: 'AWARD_REDEEMED',
    title: '🎁 Award Requested',
    getMessage: (data) => `${data.studentName} redeemed "${data.awardName}" for ${data.xpCost} XP`,
    priority: 'LOW',
  },
  AWARD_FULFILLED: {
    type: 'AWARD_FULFILLED',
    title: '✨ Award Fulfilled',
    getMessage: (data) => `Your reward "${data.awardName}" has been fulfilled!`,
    getLink: () => `/dashboard/student/awards`,
    priority: 'LOW',
  },
  // Phase 4 — Assessment Engine
  ASSESSMENT_READY_FOR_PROMOTION: {
    type: 'ASSESSMENT_READY_FOR_PROMOTION',
    title: '🎯 Student Ready for Promotion',
    getMessage: (data) =>
      `${data.studentName} has completed all lessons in ${data.subject} (${data.levelLabel}) and is ready for a promotion test.`,
    getLink: (data) =>
      `/dashboard/tutor/students/${data.studentId}/promote?subject=${data.subject}`,
    priority: 'HIGH',
  },
  ASSESSMENT_LESSON_SUBMITTED: {
    type: 'ASSESSMENT_LESSON_SUBMITTED',
    title: '📖 Lesson Submitted for Marking',
    getMessage: (data) =>
      `${data.studentName} submitted "${data.lessonTitle}" (${data.subject} Lesson ${data.lessonNumber}) for marking.`,
    getLink: (data) =>
      `/dashboard/tutor/students/${data.studentId}/assessment`,
    priority: 'MEDIUM',
  },
  ASSESSMENT_PROMOTED: {
    type: 'ASSESSMENT_PROMOTED',
    title: '🏆 Assessment Level Promoted!',
    getMessage: (data) =>
      `Great news! You have been promoted in ${data.subject} from ${data.fromLevel} to ${data.toLevel}.`,
    getLink: () => `/dashboard/student/assessment`,
    priority: 'HIGH',
  },
  ABSENCE_REPORTED: {
    type: 'ABSENCE_REPORTED',
    title: '📅 Absence Reported',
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
    title: '📝 Session report ready',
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
};

/**
 * Create a notification from a template
 */
export function createNotification(
  type: NotificationType,
  userId: string,
  data: NotificationData
): Omit<Notification, 'id' | 'createdAt'> {
  const template = NOTIFICATION_TEMPLATES[type];

  return {
    type,
    userId,
    title: template.title,
    message: template.getMessage(data),
    link: template.getLink?.(data),
    read: false,
    priority: template.priority,
    data,
  };
}

/**
 * Get notification icon based on type
 */
export function getNotificationIcon(type: NotificationType): string {
  const icons: Record<NotificationType, string> = {
    HELP_REQUEST: '🆘',
    HOMEWORK_SUBMITTED: '📝',
    HOMEWORK_GRADED: '✅',
    ACHIEVEMENT_EARNED: '🏆',
    CHILD_BADGE_EARNED: '🏅',
    SESSION_STARTING: '🔔',
    SESSION_CANCELLED: '❌',
    PARENT_MESSAGE: '💬',
    ABSENCE_WITHDRAWN: '📅',
    TICKET_ASKED: '💬',
    TICKET_REPLY: '💬',
    TUTOR_NOTE: '📋',
    GOAL_ACHIEVED: '🎯',
    AWARD_REDEEMED: '🎁',
    AWARD_FULFILLED: '✨',
    ASSESSMENT_READY_FOR_PROMOTION: '🎯',
    ASSESSMENT_LESSON_SUBMITTED: '📖',
    ASSESSMENT_PROMOTED: '🏆',
    ABSENCE_REPORTED: '📅',
    ATTENDANCE_NOTICE: '📅',
    SESSION_REPORT_READY: '📝',
    SESSION_UNRESOLVED: '⏰',
    SESSIONS_UNRESOLVED_CENTRE: '⏰',
  };

  return icons[type];
}

/**
 * Get notification color based on priority
 */
export function getNotificationColor(priority: string): string {
  const colors = {
    LOW: 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border-gray-300 dark:border-gray-700',
    MEDIUM: 'bg-blue-50 dark:bg-blue-900 text-blue-800 dark:text-blue-200 border-blue-300 dark:border-blue-700',
    HIGH: 'bg-orange-50 dark:bg-orange-900 text-orange-800 dark:text-orange-200 border-orange-300 dark:border-orange-700',
    URGENT: 'bg-red-50 dark:bg-red-900 text-red-800 dark:text-red-200 border-red-300 dark:border-red-700',
  };

  return colors[priority as keyof typeof colors] || colors.LOW;
}
