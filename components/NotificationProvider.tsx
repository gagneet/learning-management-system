"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { Notification } from '@/lib/notifications';
import { pollNotifications } from '@/lib/notification-poll';
import { useRouter } from 'next/navigation';

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  /** True once the first poll has answered (NOT-2: the bell announces only arrivals after that). */
  loaded: boolean;
  addNotification: (notification: Notification) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotification: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
}

interface NotificationProviderProps {
  children: ReactNode;
  userId?: string;
}

export function NotificationProvider({ children, userId }: NotificationProviderProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loaded, setLoaded] = useState(false);
  const router = useRouter();

  // Poll every 30 s while signed in (no userId → no poll). R2-14: a 401 stops it and goes to /login.
  useEffect(() => {
    if (!userId) return;
    return pollNotifications<Notification>({
      get: () => fetch('/api/notifications'),
      every: 30000,
      onData: (rows) => { setNotifications(rows); setLoaded(true); },
      onUnauthorised: () => router.replace('/login'),
    });
  }, [userId, router]);

  // Compute unread count as derived value
  const unreadCount = notifications.filter(n => !n.read).length;

  const addNotification = useCallback((notification: Notification) => {
    setNotifications(prev => [notification, ...prev]);
  }, []);

  const markAsRead = useCallback(async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'POST' });
      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, read: true } : n)
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await fetch('/api/notifications/read-all', { method: 'POST' });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  }, []);

  const clearNotification = useCallback(async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}`, { method: 'DELETE' });
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (error) {
      console.error('Failed to clear notification:', error);
    }
  }, []);

  const clearAll = useCallback(async () => {
    try {
      await fetch('/api/notifications', { method: 'DELETE' });
      setNotifications([]);
    } catch (error) {
      console.error('Failed to clear all notifications:', error);
    }
  }, []);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loaded,
        addNotification,
        markAsRead,
        markAllAsRead,
        clearNotification,
        clearAll,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
