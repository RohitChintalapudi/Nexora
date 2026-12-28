import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Logo } from '../Logo';
import { LogoutConfirmModal } from './LogoutConfirmModal';
import { FeedbackWidget } from './FeedbackWidget';
import { useAnalysisNotifications } from '../../context/AnalysisNotificationContext';
import { 
  LogOut, 
  ChevronDown, 
  ExternalLink,
  Menu,
  X,
  Bell,
  CheckCircle2,
  AlertCircle,
  ArrowRight
} from 'lucide-react';

export type DashboardTab = 'dashboard' | 'repositories' | 'settings';

interface DashboardLayoutProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  isGitHubConnected?: boolean;
  githubUsername?: string | null;
  onConnectClick?: () => void;
  onDisconnectClick?: () => void;
  onOpenNotificationRepo?: (repositoryId: number, status: 'COMPLETED' | 'FAILED') => void;
  isConnecting?: boolean;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  activeTab,
  onTabChange,
  isGitHubConnected = false,
  githubUsername = null,
  onConnectClick,
  onDisconnectClick,
  onOpenNotificationRepo,
  isConnecting = false,
  children,
}) => {
  const { user, logout, navigateTo } = useAuth();
  const {
    notifications,
    unreadCount,
    activeToast,
    markAllRead,
    markRead,
    clearNotifications,
    dismissToast,
  } = useAnalysisNotifications();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getUserInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const navItems: Array<{ id: DashboardTab; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'repositories', label: 'Repositories' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="dashboard-workspace min-h-screen bg-[#F1F5F9] text-slate-900 font-sans flex flex-col antialiased selection:bg-blue-600 selection:text-white">
      
      {/* ========================================================================= */}
      {/* TOP NAVBAR */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-40 bg-[#F1F5F9]/90 backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-3.5 border-b border-slate-200/60 transition-all">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          
          {/* Left: NEXORA Logo (navigates to dashboard, no animation) */}
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className="flex items-center select-none cursor-pointer focus:outline-none bg-transparent border-0 p-0 text-left transition-none active:scale-100 hover:opacity-90"
            title="Go to Dashboard"
          >
            <Logo theme="light" size={26} />
          </button>

          {/* Center: White & Royal Blue Segmented Navigation Pill */}
          <nav className="hidden md:flex items-center p-1 rounded-full bg-white border border-slate-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.03)] backdrop-blur-md">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`relative px-6 py-1.5 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-[0_2px_10px_rgba(37,99,235,0.35)]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: GitHub Integration & Profile Section */}
          <div className="flex items-center gap-2.5">
            {/* GitHub Connection Status / Action Capsule */}
            {isGitHubConnected ? (
              <div className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-full bg-white border border-slate-200/80 shadow-[0_2px_8px_rgba(0,0,0,0.03)] h-[38px]">
                {/* GitHub Icon Circle with Status Dot */}
                <div className="relative w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5 fill-white" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
                </div>

                <span className="font-mono font-bold text-slate-800 text-xs max-w-[100px] sm:max-w-[130px] truncate">
                  @{githubUsername}
                </span>

                {/* Disconnect Button */}
                {onDisconnectClick && (
                  <button
                    type="button"
                    onClick={onDisconnectClick}
                    className="px-2.5 py-1 text-[10px] font-bold text-red-600 bg-red-50/80 hover:bg-red-100 border border-red-200/70 rounded-full transition-all cursor-pointer shadow-2xs"
                    title="Disconnect GitHub"
                  >
                    Disconnect
                  </button>
                )}
              </div>
            ) : onConnectClick ? (
              <button
                type="button"
                onClick={onConnectClick}
                disabled={isConnecting}
                className="inline-flex items-center gap-2 p-1 pl-1.5 pr-4 rounded-full bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white shadow-[0_2px_8px_rgba(37,99,235,0.25)] hover:shadow-md transition-all cursor-pointer disabled:opacity-60 shrink-0 h-[38px]"
              >
                <div className="w-7 h-7 rounded-full bg-white/12 flex items-center justify-center shrink-0">
                  <svg className="w-3.5 h-3.5 fill-white" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                </div>
                <span className="text-xs font-bold tracking-tight">
                  {isConnecting ? 'Connecting...' : 'Connect GitHub'}
                </span>
              </button>
            ) : null}

            {/* In-App Notification Bell */}
            <div className="relative" ref={notifMenuRef}>
              <button
                type="button"
                onClick={() => setIsNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                className="relative w-9 h-9 rounded-full bg-white border border-slate-200/80 hover:border-slate-300 shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-center text-slate-600 hover:text-slate-900 transition-all cursor-pointer"
              >
                <Bell className="w-4 h-4 stroke-[2.2]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-[#F1F5F9]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-slate-200 shadow-[0_16px_36px_rgba(0,0,0,0.12)] p-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100">
                    <span className="font-bold text-slate-900">Notifications</span>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button
                          type="button"
                          onClick={clearNotifications}
                          className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100/80">
                    {notifications.length === 0 ? (
                      <div className="py-8 text-center text-slate-400 text-xs">
                        No notifications yet. You&apos;ll be alerted when an analysis finishes.
                      </div>
                    ) : (
                      notifications.map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => {
                            markRead(notif.id);
                            setIsNotifOpen(false);
                            onOpenNotificationRepo?.(notif.repositoryId, notif.status);
                          }}
                          className={`w-full text-left px-3 py-3 rounded-xl transition-colors flex items-start gap-2.5 cursor-pointer ${
                            notif.read ? 'hover:bg-slate-50' : 'bg-blue-50/40 hover:bg-blue-50/70'
                          }`}
                        >
                          {notif.status === 'COMPLETED' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-slate-900 leading-snug">
                              {notif.message}
                            </p>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[10px] text-slate-400">
                                {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600">
                                <span>{notif.status === 'COMPLETED' ? 'View Analysis' : 'View Details'}</span>
                                <ArrowRight className="w-3 h-3" />
                              </span>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Section */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-2.5 p-1 pl-1.5 pr-3.5 rounded-full bg-white border border-slate-200/80 hover:border-slate-300 shadow-[0_2px_8px_rgba(0,0,0,0.03)] hover:shadow-md transition-all cursor-pointer text-left"
              >
                {/* Coral / Orange-Red Gradient Avatar Circle */}
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-red-500 text-white flex items-center justify-center font-extrabold text-[11px] shadow-xs shrink-0">
                  {getUserInitials(user?.name)}
                </div>

                {/* Stacked Name & Role */}
                <div className="hidden sm:flex flex-col leading-tight max-w-[120px]">
                  <span className="font-bold text-xs text-slate-900 truncate">
                    {user?.name || 'Developer'}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400 truncate">
                    {user?.email ? user.email.split('@')[0] : 'workspace · owner'}
                  </span>
                </div>

                <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5 shrink-0" />
              </button>

              {/* User Dropdown Menu */}
              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-[0_16px_36px_rgba(0,0,0,0.1)] p-2 z-50 flex flex-col gap-1 text-xs animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-3.5 py-3 border-b border-slate-100 bg-slate-50/80 rounded-xl mb-1">
                    <p className="font-bold text-slate-900 truncate">
                      {user?.name || 'Developer'}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 truncate mt-0.5">
                      {user?.email || 'user@nexora.dev'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      navigateTo('home');
                    }}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl hover:bg-slate-100 text-slate-700 font-bold text-left cursor-pointer transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 text-slate-400" />
                    <span>Public Landing Page</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsUserMenuOpen(false);
                      setIsLogoutModalOpen(true);
                    }}
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl hover:bg-red-50 text-red-600 font-bold text-left cursor-pointer transition-colors mt-0.5"
                  >
                    <LogOut className="w-4 h-4 text-red-500" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>

            {/* Mobile Nav Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
              className="md:hidden p-2 rounded-full bg-white border border-slate-200 text-slate-700 hover:text-slate-950"
              aria-label="Toggle navigation menu"
            >
              {isMobileNavOpen ? <X className="w-4 h-4 stroke-[2.5]" /> : <Menu className="w-4 h-4 stroke-[2.5]" />}
            </button>
          </div>
        </div>

        {/* Mobile Segmented Bar */}
        {isMobileNavOpen && (
          <div className="md:hidden mt-2 p-1.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onTabChange(item.id);
                    setIsMobileNavOpen(false);
                  }}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-bold text-left transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Workspace Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {children}
      </main>

      {/* Floating Toast for Completed/Failed Background Analysis */}
      {activeToast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full bg-white border border-slate-200/90 rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.12)] p-4 flex items-start gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
          {activeToast.status === 'COMPLETED' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900">
              {activeToast.status === 'COMPLETED' ? 'Analysis Ready' : 'Analysis Failed'}
            </p>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
              {activeToast.message}
            </p>
            <div className="mt-2.5 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  markRead(activeToast.id);
                  dismissToast();
                  onOpenNotificationRepo?.(activeToast.repositoryId, activeToast.status);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors cursor-pointer"
              >
                <span>{activeToast.status === 'COMPLETED' ? 'View Analysis' : 'Inspect Error'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={dismissToast}
                className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Logout Confirmation Popup Modal */}
      <LogoutConfirmModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
        onConfirm={logout}
      />

      {/* Floating Feedback Widget (authenticated dashboard only) */}
      <FeedbackWidget />
    </div>
  );
};
