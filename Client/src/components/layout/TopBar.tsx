import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useThemeStore } from '@/stores/themeStore';
import { useAuthStore } from '@/stores/authStore';
import {
  Menu,
  Bell,
  Sun,
  Moon,
  Search,
  ChevronRight,
  Sparkles,
  X,
  Code2,
  FileText,
  BookOpen,
  Database,
  TrendingUp,
  Map,
  User,
  Mic,
  CheckCircle2,
  Sliders,
  ExternalLink,
  Layers,
} from 'lucide-react';

interface TopBarProps {
  onMenuClick: () => void;
  title?: string;
}

interface SearchItem {
  id: string;
  title: string;
  category: 'Pages' | 'Actions' | 'Topics';
  path: string;
  icon: React.ReactNode;
  desc?: string;
}

const SEARCH_ITEMS: SearchItem[] = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    category: 'Pages',
    path: '/dashboard',
    icon: <Sparkles className="w-4 h-4 text-primary" />,
    desc: 'Preparation progress, readiness score, and activity feed',
  },
  {
    id: 'ai-interview',
    title: 'AI Interview Studio',
    category: 'Pages',
    path: '/ai-interview',
    icon: <Mic className="w-4 h-4 text-primary" />,
    desc: 'Real-time conversational voice mock interview hub',
  },
  {
    id: 'live-voice',
    title: 'Live Voice Interview Room',
    category: 'Actions',
    path: '/ai-interview/live',
    icon: <Mic className="w-4 h-4 text-electric" />,
    desc: 'Launch active bidirectional voice interview session',
  },
  {
    id: 'practice',
    title: 'Practice Arena',
    category: 'Pages',
    path: '/practice',
    icon: <BookOpen className="w-4 h-4 text-amber-accent" />,
    desc: 'Write your own answers and receive instant AI rubric grading',
  },
  {
    id: 'coding',
    title: 'Coding Arena',
    category: 'Pages',
    path: '/coding',
    icon: <Code2 className="w-4 h-4 text-cyan" />,
    desc: 'Algorithmic code editor with interactive test execution',
  },
  {
    id: 'resume',
    title: 'Resume Analyzer',
    category: 'Pages',
    path: '/resume',
    icon: <FileText className="w-4 h-4 text-coral" />,
    desc: 'ATS score, skill gap breakdown, and JD matcher',
  },
  {
    id: 'questions',
    title: 'Question Bank',
    category: 'Pages',
    path: '/questions',
    icon: <Database className="w-4 h-4 text-teal" />,
    desc: 'Browse interview questions and model answers across CS & HR subjects',
  },
  {
    id: 'flashcards-3d',
    title: '3D Flashcards Study Deck',
    category: 'Actions',
    path: '/questions?mode=flashcards',
    icon: <Layers className="w-4 h-4 text-cyan" />,
    desc: 'Interactive 3D flip flashcards across CS, System Design, DBMS, and HR',
  },
  {
    id: 'progress',
    title: 'Progress & Analytics',
    category: 'Pages',
    path: '/progress',
    icon: <TrendingUp className="w-4 h-4 text-primary" />,
    desc: 'Performance trend graphs, topic mastery, and weak areas',
  },
  {
    id: 'roadmap',
    title: 'Career Roadmap',
    category: 'Pages',
    path: '/roadmap',
    icon: <Map className="w-4 h-4 text-cyan" />,
    desc: 'Personalized week-by-week technical interview prep plan',
  },
  {
    id: 'profile',
    title: 'Profile & Settings',
    category: 'Pages',
    path: '/profile',
    icon: <User className="w-4 h-4 text-text-muted" />,
    desc: 'Target role, tech stack, password, and preferences',
  },
  {
    id: 'topic-dsa',
    title: 'Data Structures & Algorithms',
    category: 'Topics',
    path: '/practice?category=DSA',
    icon: <Code2 className="w-4 h-4 text-primary" />,
    desc: 'Arrays, trees, graphs, dynamic programming',
  },
  {
    id: 'topic-system-design',
    title: 'System Design',
    category: 'Topics',
    path: '/practice?category=System%20Design',
    icon: <Sliders className="w-4 h-4 text-cyan" />,
    desc: 'Scalability, microservices, caching, databases',
  },
  {
    id: 'topic-dbms',
    title: 'Database Management Systems',
    category: 'Topics',
    path: '/practice?category=DBMS',
    icon: <Database className="w-4 h-4 text-warning" />,
    desc: 'ACID transactions, SQL vs NoSQL, indexing, normalization',
  },
];

const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Real-Time Voice AI Interviewer Active',
    desc: 'Simulate technical and behavioral rounds with low-latency spoken AI.',
    time: 'Just now',
    read: false,
    link: '/ai-interview',
  },
  {
    id: 'notif-2',
    title: 'Placement Readiness Score',
    desc: 'Track your readiness across interviews, coding problems, and skill milestones.',
    time: '2 hours ago',
    read: false,
    link: '/progress',
  },
  {
    id: 'notif-3',
    title: 'Resume ATS Evaluation',
    desc: 'Upload your latest resume to analyze matching keywords against your target role.',
    time: 'Yesterday',
    read: true,
    link: '/resume',
  },
];

const TopBar: React.FC<TopBarProps> = ({ onMenuClick, title }) => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useThemeStore();
  const user = useAuthStore((s) => s.user);

  // Search Modal state
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Notifications Popover state
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const notifRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Global shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsNotifOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auto-focus search input when opened
  useEffect(() => {
    if (isSearchOpen) {
      setSelectedIndex(0);
      setTimeout(() => searchInputRef.current?.focus(), 50);
    } else {
      setSearchQuery('');
    }
  }, [isSearchOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [searchQuery]);

  // Click outside to close notifications
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    if (isNotifOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isNotifOpen]);

  const handleSelectSearchItem = (item: { id: string; path: string }) => {
    setIsSearchOpen(false);
    if (item.id === 'theme-toggle') {
      toggleTheme();
      return;
    }
    navigate(item.path);
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleDismissNotif = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const commandItems: SearchItem[] = [
    ...SEARCH_ITEMS,
    {
      id: 'theme-toggle',
      title: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`,
      category: 'Actions',
      path: '#theme',
      icon: theme === 'dark' ? <Sun className="w-4 h-4 text-amber-accent" /> : <Moon className="w-4 h-4 text-accent" />,
      desc: 'Toggle high-contrast editorial light and dark themes',
    },
  ];

  const filteredItems = commandItems.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.desc?.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const activeItem = filteredItems[Math.min(selectedIndex, filteredItems.length - 1)];
      if (activeItem) handleSelectSearchItem(activeItem);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-surface/90 backdrop-blur-xl border-b border-border flex items-center justify-between px-4 lg:px-6 transition-all duration-300 relative">
        <div className="hidden lg:block absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-cobalt via-cyan to-lime-accent" />
        {/* Left */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-soft transition-all duration-200 ease-spring active:scale-95"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          {title && (
            <h1 className="font-display text-heading-3 font-bold tracking-tight text-gradient-spectrum hidden sm:block animate-fade-in">
              {title}
            </h1>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* Quick Search Bar */}
          <button
            onClick={() => setIsSearchOpen(true)}
            className="btn-3d btn-3d-secondary flex items-center justify-between gap-3 sm:min-w-[220px] px-3 py-1.5 rounded-md text-text-muted hover:text-text-primary bg-surface-soft hover:bg-surface-hover border border-border hover:border-border-strong"
            aria-label="Search website"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-text-muted" />
              <span className="hidden sm:inline text-body-sm font-medium text-text-secondary">
                Search...
              </span>
            </span>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-text-muted bg-surface border border-border rounded">
              ⌘K
            </kbd>
          </button>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="btn-3d btn-3d-secondary w-9 h-9 rounded-md border border-border bg-surface-soft hover:bg-surface-hover text-text-secondary hover:text-text-primary inline-flex items-center justify-center tooltip-trigger"
            data-tooltip={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>

          {/* Notifications Popover */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setIsNotifOpen((prev) => !prev)}
              className="btn-3d btn-3d-secondary relative w-9 h-9 rounded-md border border-border bg-surface-soft hover:bg-surface-hover text-text-secondary hover:text-text-primary inline-flex items-center justify-center tooltip-trigger"
              data-tooltip="Notifications"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-cobalt text-white text-[0.6rem] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown Panel */}
            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-surface-elevated border border-border-strong modal-3d-surface z-50 overflow-hidden">
                <div className="p-3.5 border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-body-sm text-text-primary">
                      Notifications
                    </span>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-electric/15 text-electric text-[10px] font-bold">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-caption text-primary hover:text-primary-hover font-semibold transition-colors"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-border/60">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => {
                        setIsNotifOpen(false);
                        navigate(notif.link);
                      }}
                      className={cn(
                        'p-3.5 hover:bg-surface-hover cursor-pointer transition-colors flex items-start gap-3',
                        !notif.read && 'bg-primary/5',
                      )}
                    >
                      <span
                        className={cn(
                          'w-2 h-2 rounded-full mt-1.5 shrink-0',
                          notif.read ? 'bg-transparent' : 'bg-electric',
                        )}
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-body-sm font-semibold text-text-primary leading-tight">
                          {notif.title}
                        </p>
                        <p className="text-caption text-text-secondary mt-0.5 line-clamp-2 leading-relaxed">
                          {notif.desc}
                        </p>
                        <span className="text-[10px] text-text-muted mt-1 block">
                          {notif.time}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDismissNotif(notif.id, e)}
                        className="p-1 rounded text-text-muted hover:text-text-primary hover:bg-surface-soft shrink-0"
                        aria-label={`Dismiss ${notif.title}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {notifications.length === 0 && (
                    <div className="py-8 text-center text-caption text-text-muted">
                      All caught up.
                    </div>
                  )}
                </div>

                <div className="p-2.5 bg-surface-soft border-t border-border text-center">
                  <button
                    onClick={() => {
                      setIsNotifOpen(false);
                      navigate('/progress');
                    }}
                    className="text-caption font-semibold text-primary hover:text-primary-hover"
                  >
                    View preparation analytics &rarr;
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Profile Button — Navigates to /profile */}
          <button
            onClick={() => navigate('/profile')}
            className="ml-2 flex items-center gap-2.5 pl-3 border-l border-border hover:bg-surface-soft rounded-lg py-1.5 pr-2 transition-all duration-200 ease-smooth group"
            aria-label="Go to profile settings"
          >
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center transition-all duration-200 group-hover:shadow-glow-sm group-hover:scale-105">
              <span className="text-body-sm font-semibold text-primary">
                {user?.name?.charAt(0) || 'U'}
              </span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-body-sm font-medium text-text-primary leading-tight">
                {user?.name || 'User'}
              </p>
              <p className="text-caption text-text-muted leading-tight">
                {user?.targetRole || 'Candidate'}
              </p>
            </div>
            <ChevronRight className="h-3.5 w-3.5 text-text-muted group-hover:text-text-primary group-hover:translate-x-0.5 transition-all duration-200 hidden md:block" />
          </button>
        </div>
      </header>

      {/* ───────────────────────────────────────────────────────────── */}
      {/* Quick Search & Command Palette Modal                          */}
      {/* ───────────────────────────────────────────────────────────── */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-md animate-fade-in"
            onClick={() => setIsSearchOpen(false)}
          />

          {/* Modal Container */}
          <div className="relative w-full max-w-xl bg-surface-elevated border border-border-strong shadow-modal rounded-xl overflow-hidden z-10 animate-scale-in">
            {/* Search Input Bar */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border">
              <Search className="w-5 h-5 text-text-muted shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search modules, flashcards, topics, or actions..."
                className="w-full bg-transparent text-text-primary text-body placeholder:text-text-muted focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-1 rounded text-text-muted hover:text-text-primary"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-text-muted bg-surface-soft border border-border rounded shrink-0">
                ESC
              </kbd>
            </div>

            {/* Filtered Search Results */}
            <div className="max-h-96 overflow-y-auto p-2 space-y-1">
              {filteredItems.length > 0 ? (
                filteredItems.map((item, idx) => (
                  <button
                    key={item.id}
                    onClick={() => handleSelectSearchItem(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={cn(
                      'w-full flex items-center justify-between p-3 rounded-xl text-left transition-all duration-150 group border',
                      idx === selectedIndex
                        ? 'bg-surface-hover border-cobalt/40 shadow-soft'
                        : 'border-transparent hover:bg-surface-hover',
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-surface-soft border border-border text-text-muted group-hover:text-primary shrink-0 transition-colors">
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <span className="block text-body-sm font-semibold text-text-primary truncate">
                          {item.title}
                        </span>
                        {item.desc && (
                          <span className="block text-caption text-text-secondary truncate mt-0.5">
                            {item.desc}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-text-muted px-2 py-0.5 rounded bg-surface-soft border border-border shrink-0 ml-2">
                      {item.category}
                    </span>
                  </button>
                ))
              ) : (
                <div className="py-12 text-center text-text-muted">
                  <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-body-sm">No results found for &ldquo;{searchQuery}&rdquo;</p>
                  <p className="text-caption text-text-secondary mt-1">
                    Try searching for &ldquo;Interview&rdquo;, &ldquo;Coding&rdquo;, or &ldquo;Resume&rdquo;
                  </p>
                </div>
              )}
            </div>

            {/* Quick Footer */}
            <div className="px-4 py-2.5 bg-surface-soft/80 border-t border-border flex items-center justify-between text-caption text-text-muted">
              <span>Navigate with click or arrow keys</span>
              <span>Artem AI Prep</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default TopBar;
