import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { API_BASE_URL } from '../lib/api';
import type { AnalysisJob } from '../hooks/useAnalysisJob';
import type { SavedRepository } from '../hooks/useRepositories';

export interface AnalysisNotification {
  id: string;
  repositoryId: number;
  repositoryName: string;
  status: 'COMPLETED' | 'FAILED';
  message: string;
  createdAt: string;
  read: boolean;
}

interface AnalysisNotificationContextValue {
  trackedJobs: Record<number, AnalysisJob>;
  notifications: AnalysisNotification[];
  unreadCount: number;
  activeToast: AnalysisNotification | null;
  trackJob: (job: AnalysisJob, repositoryName?: string) => void;
  syncRepositories: (repos: SavedRepository[]) => void;
  markAllRead: () => void;
  markRead: (id: string) => void;
  clearNotifications: () => void;
  dismissToast: () => void;
}

const AnalysisNotificationContext = createContext<AnalysisNotificationContextValue | null>(null);

const STORAGE_KEY = 'nexora_analysis_notifications';

export const AnalysisNotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuth();
  const [trackedJobs, setTrackedJobs] = useState<Record<number, AnalysisJob>>({});
  const [notifications, setNotifications] = useState<AnalysisNotification[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [activeToast, setActiveToast] = useState<AnalysisNotification | null>(null);

  const repoNamesRef = useRef<Record<number, string>>({});
  const notifiedJobIdsRef = useRef<Set<number>>(new Set());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getAuthToken = useCallback(() => token || localStorage.getItem('nexora_token'), [token]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications.slice(0, 20)));
    } catch {
      // Ignore storage quota errors
    }
  }, [notifications]);

  const pushNotification = useCallback((job: AnalysisJob, repoName: string) => {
    if (notifiedJobIdsRef.current.has(job.id)) return;
    notifiedJobIdsRef.current.add(job.id);

    const status = job.status === 'COMPLETED' ? 'COMPLETED' : 'FAILED';
    const item: AnalysisNotification = {
      id: `job-${job.id}-${Date.now()}`,
      repositoryId: job.repositoryId,
      repositoryName: repoName,
      status,
      message:
        status === 'COMPLETED'
          ? `Analysis complete for ${repoName}. Architecture & AI insights are ready.`
          : `Analysis failed for ${repoName}: ${job.errorMessage || 'Please try again.'}`,
      createdAt: new Date().toISOString(),
      read: false,
    };

    setNotifications((prev) => [item, ...prev].slice(0, 20));
    setActiveToast(item);

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setActiveToast((curr) => (curr?.id === item.id ? null : curr));
    }, 10000);

    window.dispatchEvent(new CustomEvent('nexora:analysis-completed', { detail: { job } }));
  }, []);

  const trackJob = useCallback((job: AnalysisJob, repositoryName?: string) => {
    if (!job || !job.repositoryId) return;
    if (repositoryName) {
      repoNamesRef.current[job.repositoryId] = repositoryName;
    } else if (job.repositoryName) {
      repoNamesRef.current[job.repositoryId] = job.repositoryName;
    }

    setTrackedJobs((prev) => ({
      ...prev,
      [job.repositoryId]: job,
    }));
  }, []);

  const syncRepositories = useCallback(
    (repos: SavedRepository[]) => {
      for (const repo of repos) {
        repoNamesRef.current[repo.id] = repo.name;
        if (
          repo.latestJobId &&
          (repo.latestJobStatus === 'QUEUED' || repo.latestJobStatus === 'PROCESSING')
        ) {
          setTrackedJobs((prev) => {
            const existing = prev[repo.id];
            if (existing && existing.id === repo.latestJobId) return prev;
            return {
              ...prev,
              [repo.id]: {
                id: repo.latestJobId!,
                repositoryId: repo.id,
                repositoryName: repo.name,
                repositoryFullName: repo.fullName,
                status: repo.latestJobStatus!,
                currentStage: (repo.latestJobStage as AnalysisJob['currentStage']) || 'QUEUED',
                createdAt: repo.updatedAt || new Date().toISOString(),
              },
            };
          });
        }
      }
    },
    []
  );

  // Global background poller for all active (QUEUED / PROCESSING) jobs
  useEffect(() => {
    const activeEntries = Object.values(trackedJobs).filter(
      (j) => j.status === 'QUEUED' || j.status === 'PROCESSING'
    );
    if (activeEntries.length === 0) return;

    const pollAll = async () => {
      const authToken = getAuthToken();
      if (!authToken) return;

      await Promise.all(
        activeEntries.map(async (activeJob) => {
          try {
            const res = await fetch(`${API_BASE_URL}/api/analysis/jobs/${activeJob.id}`, {
              headers: {
                Authorization: `Bearer ${authToken}`,
                Accept: 'application/json',
              },
            });
            if (!res.ok) return;
            const data = await res.json();
            if (!data.success || !data.job) return;

            const updated: AnalysisJob = data.job;
            const repoName =
              updated.repositoryName ||
              repoNamesRef.current[updated.repositoryId] ||
              `Repository #${updated.repositoryId}`;

            setTrackedJobs((prev) => ({
              ...prev,
              [updated.repositoryId]: updated,
            }));

            if (updated.status === 'COMPLETED' || updated.status === 'FAILED') {
              pushNotification(updated, repoName);
            }
          } catch {
            // Non-fatal background polling error
          }
        })
      );
    };

    const interval = setInterval(pollAll, 2500);
    return () => clearInterval(interval);
  }, [trackedJobs, getAuthToken, pushNotification]);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const markRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const dismissToast = useCallback(() => {
    setActiveToast(null);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <AnalysisNotificationContext.Provider
      value={{
        trackedJobs,
        notifications,
        unreadCount,
        activeToast,
        trackJob,
        syncRepositories,
        markAllRead,
        markRead,
        clearNotifications,
        dismissToast,
      }}
    >
      {children}
    </AnalysisNotificationContext.Provider>
  );
};

export function useAnalysisNotifications() {
  const ctx = useContext(AnalysisNotificationContext);
  if (!ctx) {
    throw new Error('useAnalysisNotifications must be used within AnalysisNotificationProvider');
  }
  return ctx;
}
