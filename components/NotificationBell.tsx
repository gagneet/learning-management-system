"use client";
// @featuretrace:notifications — NOT-2: the bell. Token colours, an icon per type, severity in words, focus handling, new arrivals announced.
// Layer: frontend
// Data flow: NotificationProvider (GET /api/notifications every 30 s) → bell → POST /api/notifications/[id]/read, /read-all, DELETE (own rows; global)
// Related: components/NotificationProvider.tsx
//          lib/notifications.ts (templates, severityWord, newArrivalsText)
// Tests: tests/api/notification-bell.test.ts
import { createElement, useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Award, Bell, CalendarCheck, CalendarClock, CalendarX, ClipboardCheck, Clock, FileText, Inbox, LifeBuoy,
  MessageCircleQuestion, MessageSquareReply, TrendingUp, type LucideIcon,
} from 'lucide-react';
import { useNotifications } from './NotificationProvider';
import { newArrivalsText, severityWord, type Notification, type NotificationType } from '@/lib/notifications';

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
};

/** Older rows may carry a type that is no longer sent: they get the bell. */
export function iconFor(type: string): LucideIcon {
  return ICONS[type as NotificationType] ?? Bell;
}

/** Left rule colour by priority (non-text mark, from NEED_STATES via Tailwind `need-*`). */
const RULE: Record<Notification['priority'], string> = {
  URGENT: 'border-l-need-help',
  HIGH: 'border-l-need-stuck',
  MEDIUM: 'border-l-transparent',
  LOW: 'border-l-transparent',
};

function timeAgo(date: Date | string): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export function NotificationItem({ n, onOpen }: { n: Notification; onOpen: (n: Notification) => void }) {
  const severity = severityWord(n.priority);
  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={`flex w-full items-start gap-3 border-l-4 px-4 py-3 text-left transition-colors hover:bg-subtle focus:bg-subtle focus:outline-none dark:hover:bg-gray-700 dark:focus:bg-gray-700 ${RULE[n.priority] ?? RULE.LOW} ${n.read ? '' : 'bg-paper dark:bg-gray-700/40'}`}
    >
      {createElement(iconFor(n.type), { className: 'mt-0.5 h-5 w-5 shrink-0 text-ink-2 dark:text-gray-300', 'aria-hidden': true })}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={`truncate text-sm text-ink dark:text-white ${n.read ? 'font-medium' : 'font-semibold'}`}>{n.title}</span>
          {severity && <span className="shrink-0 font-mono text-[11px] font-medium uppercase tracking-wide text-ink-2 dark:text-gray-300">{severity}</span>}
          {!n.read && (
            <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-[var(--role,#2F62B8)]">
              <span className="sr-only">Unread</span>
            </span>
          )}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-sm text-ink-2 dark:text-gray-300">{n.message}</span>
        <time dateTime={new Date(n.createdAt).toISOString()} className="mt-1 block text-xs text-ink-3 dark:text-gray-400">
          {timeAgo(n.createdAt)}
        </time>
      </span>
    </button>
  );
}

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const { notifications, unreadCount, loaded, markAsRead, markAllAsRead, clearAll } = useNotifications();

  // Announce arrivals between polls, never the first load (state from the previous render, no effect needed).
  const seen = loaded ? unreadCount : null;
  const [prevSeen, setPrevSeen] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');
  if (seen !== prevSeen) {
    setAnnouncement(newArrivalsText(prevSeen, seen));
    setPrevSeen(seen);
  }

  useEffect(() => {
    if (!isOpen) return;
    headingRef.current?.focus();
    const close = (refocus: boolean) => {
      setIsOpen(false);
      setConfirmClear(false);
      if (refocus) buttonRef.current?.focus();
    };
    const onClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) close(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(true);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const shut = () => {
    setIsOpen(false);
    setConfirmClear(false);
  };

  const open = (n: Notification) => {
    markAsRead(n.id);
    shut();
    // Only follow in-app links (older notifications may carry external URLs).
    if (n.link && n.link.startsWith('/') && !n.link.startsWith('//')) router.push(n.link);
  };

  const linkish = 'text-xs font-medium underline-offset-4 hover:underline';
  const textButton = `${linkish} text-ink-2 hover:text-ink dark:text-gray-300 dark:hover:text-white`;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        ref={buttonRef}
        onClick={() => (isOpen ? shut() : setIsOpen(true))}
        className="relative flex h-[38px] w-[38px] items-center justify-center rounded-[10px] border border-line bg-white text-ink-2 transition-colors hover:text-ink dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:text-white"
        aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
        aria-expanded={isOpen}
        aria-haspopup="true"
        title="Notifications"
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
      </button>
      {unreadCount > 0 && (
        // Outside the button so its accessible name ("Notifications (N unread)") is its only text (WCAG 2.5.3).
        <span aria-hidden="true" className="pointer-events-none absolute right-0 top-0 inline-flex -translate-y-1/4 translate-x-1/4 items-center justify-center rounded-full bg-need-help px-2 py-1 text-xs font-bold leading-none text-white">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
      <p className="sr-only" aria-live="polite">{announcement}</p>

      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 max-h-[32rem] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-card border border-line bg-white shadow-popover dark:border-gray-700 dark:bg-gray-800">
          <div className="sticky top-0 flex items-center justify-between gap-2 border-b border-line bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
            <h3 ref={headingRef} tabIndex={-1} className="text-base font-semibold text-ink focus:outline-none dark:text-white">
              Notifications
              {unreadCount > 0 && <span className="ml-2 text-sm font-normal text-ink-2 dark:text-gray-300">({unreadCount} unread)</span>}
            </h3>
            {confirmClear ? (
              <div className="flex items-center gap-3" role="group" aria-label="Clear all notifications">
                <span className="text-xs text-ink dark:text-white">Clear all {notifications.length}?</span>
                <button type="button" onClick={() => { clearAll(); setConfirmClear(false); }} className={`${linkish} text-need-help dark:text-red-300`}>Yes, clear</button>
                <button type="button" onClick={() => setConfirmClear(false)} className={textButton}>Keep</button>
              </div>
            ) : (
              <div className="flex gap-3">
                {unreadCount > 0 && <button type="button" onClick={markAllAsRead} className={textButton}>Mark all read</button>}
                {notifications.length > 0 && <button type="button" onClick={() => setConfirmClear(true)} className={textButton}>Clear all</button>}
              </div>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <Inbox className="mx-auto mb-4 h-10 w-10 text-mute" aria-hidden="true" />
              <p className="text-sm text-ink-2 dark:text-gray-300">No notifications yet.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line dark:divide-gray-700">
              {notifications.map((n) => (
                <li key={n.id}><NotificationItem n={n} onOpen={open} /></li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
