import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, BookOpen, Sparkles, Code2, User,
} from 'lucide-react';

const mobileNavItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, activeTxt: 'text-accent', activeBg: 'bg-cobalt/15' },
  { path: '/practice', label: 'Practice', icon: BookOpen, activeTxt: 'text-amber-accent', activeBg: 'bg-amber-accent/15' },
  { path: '/ai-interview', label: 'Interview', icon: Sparkles, activeTxt: 'text-cyan', activeBg: 'bg-cyan/15' },
  { path: '/coding', label: 'Coding', icon: Code2, activeTxt: 'text-emerald', activeBg: 'bg-emerald/15' },
  { path: '/profile', label: 'Profile', icon: User, activeTxt: 'text-lime-accent', activeBg: 'bg-lime-accent/15' },
];

export const BottomNav: React.FC = () => {
  const location = useLocation();

  return (
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-xl border-t border-border px-2 py-1.5 shadow-modal"
      aria-label="Mobile bottom navigation"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {mobileNavItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex flex-col items-center justify-center py-1 px-3 rounded-md text-caption font-medium transition-colors duration-150 select-none',
                isActive
                  ? item.activeTxt
                  : 'text-text-muted hover:text-text-secondary',
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <div
                className={cn(
                  'p-1 rounded-md transition-all duration-150 active:translate-y-0.5',
                  isActive ? cn(item.activeBg, 'badge-3d border border-border-strong') : 'bg-transparent border border-transparent',
                )}
              >
                <Icon className={cn('h-4.5 w-4.5', isActive && item.activeTxt)} />
              </div>
              <span className="text-[0.6875rem] mt-0.5 tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;

