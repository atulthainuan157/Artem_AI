import React from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useThemeStore } from '@/stores/themeStore';
import { useAuthStore } from '@/stores/authStore';
import { Menu, Bell, Sun, Moon, Search, ChevronRight, Sparkles } from 'lucide-react';

interface TopBarProps {
  onMenuClick: () => void;
  title?: string;
}

const TopBar: React.FC<TopBarProps> = ({ onMenuClick, title }) => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useThemeStore();
  const user = useAuthStore((s) => s.user);
  const unreadCount = 0;

  return (
    <header className="sticky top-0 z-30 h-16 bg-surface/80 backdrop-blur-xl border-b border-border flex items-center justify-between px-4 lg:px-6 transition-all duration-300">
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
          <h1 className="text-heading-3 font-semibold text-text-primary hidden sm:block animate-fade-in">{title}</h1>
        )}
      </div>

      {/* Right */}
      <div className="flex items-center gap-1">
        {/* Search */}
        <button
          className="p-2.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-soft transition-all duration-200 ease-spring active:scale-95 tooltip-trigger"
          data-tooltip="Search"
          aria-label="Search"
        >
          <Search className="h-[18px] w-[18px]" />
        </button>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-soft transition-all duration-200 ease-spring active:scale-95 tooltip-trigger"
          data-tooltip={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
        >
          {theme === 'light' ? (
            <Moon className="h-[18px] w-[18px] transition-transform duration-300 hover:rotate-12" />
          ) : (
            <Sun className="h-[18px] w-[18px] transition-transform duration-300 hover:rotate-45" />
          )}
        </button>

        {/* Notifications */}
        <button
          className="relative p-2.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-soft transition-all duration-200 ease-spring active:scale-95 tooltip-trigger"
          data-tooltip="Notifications"
          aria-label="Notifications"
        >
          <Bell className="h-[18px] w-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4.5 h-4.5 rounded-full bg-error text-white text-[0.6rem] font-bold flex items-center justify-center badge-pulse animate-bounce-in">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Profile — navigates to /profile */}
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
            <p className="text-body-sm font-medium text-text-primary leading-tight">{user?.name || 'User'}</p>
            <p className="text-caption text-text-muted leading-tight">{user?.targetRole || 'Candidate'}</p>
          </div>
          <ChevronRight className="h-3.5 w-3.5 text-text-muted group-hover:text-text-primary group-hover:translate-x-0.5 transition-all duration-200 hidden md:block" />
        </button>
      </div>
    </header>
  );
};

export default TopBar;

