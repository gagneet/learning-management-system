// @featuretrace:notifications — NOT-2: one icon per notification type, shared by the bell and the student News card (server-safe).
// Layer: frontend
// Data flow: notification type → lucide icon (global)
// Related: components/NotificationBell.tsx
//          components/student-home/NewsCard.tsx
// Tests: tests/api/notification-bell.test.ts
import {
  Award, Bell, CalendarCheck, CalendarClock, CalendarX, ClipboardCheck, Clock, FileText, Gift, KeyRound, LifeBuoy, MessageCircleQuestion, MessageSquareReply, NotebookPen, PencilLine, Target, TrendingUp, type LucideIcon,
} from 'lucide-react';
import type { NotificationType } from '@/lib/notifications';

/** One icon per type: a new type without an icon fails the type check. */
const ICONS: Record<NotificationType, LucideIcon> = {
  HELP_REQUEST: LifeBuoy,
  ACHIEVEMENT_EARNED: Award,
  CHILD_BADGE_EARNED: Award,
  ABSENCE_WITHDRAWN: CalendarCheck,
  TICKET_ASKED: MessageCircleQuestion,
  TICKET_REPLY: MessageSquareReply,
  ASSESSMENT_READY_FOR_PROMOTION: TrendingUp,
  ASSESSMENT_LESSON_SUBMITTED: ClipboardCheck,
  ASSESSMENT_PROMOTED: TrendingUp,
  ABSENCE_REPORTED: CalendarX,
  ATTENDANCE_NOTICE: CalendarClock,
  SESSION_REPORT_READY: FileText,
  SESSION_UNRESOLVED: Clock,
  SESSIONS_UNRESOLVED_CENTRE: Clock,
  LESSON_SUGGESTION_RECEIVED: PencilLine,
  LESSON_SUGGESTION_DECIDED: PencilLine,
  REDEMPTION_WAITING: Gift,
  REDEMPTION_DECIDED: Gift,
  CHILD_REDEMPTION_DECIDED: Gift,
  PASSWORD_RESET_ISSUED: KeyRound,
  HOMEWORK_ASSIGNED: NotebookPen,
  CHILD_HOMEWORK_ASSIGNED: NotebookPen,
  GROUP_GOAL_SET: Target,
};

/** Older rows may carry a type that is no longer sent: they get the bell. */
export function iconFor(type: string): LucideIcon {
  return ICONS[type as NotificationType] ?? Bell;
}
