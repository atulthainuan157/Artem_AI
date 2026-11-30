import React, { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, BookOpen, Sparkles, Code2, FileText,
  Database, TrendingUp, Map, User, ChevronLeft, Menu,
} from 'lucide-react';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, activeCls: 'bg-cobalt/15 text-text-primary border-cobalt/40', barCls: 'bg-cobalt', iconCls: 'text-accent' },
  { path: '/practice', label: 'Practice', icon: BookOpen, activeCls: 'bg-amber-accent/15 text-text-primary border-amber-accent/40', barCls: 'bg-amber-accent', iconCls: 'text-amber-accent' },
  { path: '/ai-interview', label: 'AI Interview', icon: Sparkles, activeCls: 'bg-cyan/15 text-text-primary border-cyan/40', barCls: 'bg-cyan', iconCls: 'text-cyan' },
  { path: '/coding', label: 'Coding', icon: Code2, activeCls: 'bg-emerald/15 text-text-primary border-emerald/40', barCls: 'bg-emerald', iconCls: 'text-emerald' },
  { path: '/resume', label: 'Resume Analyzer', icon: FileText, activeCls: 'bg-coral/15 text-text-primary border-coral/40', barCls: 'bg-coral', iconCls: 'text-coral' },
  { path: '/questions', label: 'Question Bank', icon: Database, activeCls: 'bg-teal/15 text-text-primary border-teal/40', barCls: 'bg-teal', iconCls: 'text-teal' },
  { path: '/progress', label: 'Progress', icon: TrendingUp, activeCls: 'bg-emerald/15 text-text-primary border-emerald/40', barCls: 'bg-emerald', iconCls: 'text-emerald' },
  { path: '/roadmap', label: 'Roadmap', icon: Map, activeCls: 'bg-lime-accent/15 text-text-primary border-lime-accent/40', barCls: 'bg-lime-accent', iconCls: 'text-lime-accent' },
  { path: '/profile', label: 'Profile', icon: User, activeCls: 'bg-cobalt/15 text-text-primary border-cobalt/40', barCls: 'bg-cobalt', iconCls: 'text-accent' },
];

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  isCollapsed: boolean;
  onCollapse: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onToggle, isCollapsed, onCollapse }) => {
  const location = useLocation();

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
          onClick={onToggle}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 h-full bg-surface/95 backdrop-blur-xl border-r border-border z-50 flex flex-col transition-all duration-300 ease-smooth',
          'lg:relative lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          isCollapsed ? 'lg:w-[72px]' : 'lg:w-sidebar',
          'w-sidebar',
        )}
      >
        {/* Logo */}
        <div className={cn(
          'flex items-center h-16 border-b border-border px-4 relative',
          isCollapsed ? 'justify-center' : 'justify-between',
        )}>
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-cobalt via-cyan to-lime-accent" />
          {!isCollapsed && (
            <Link to="/dashboard" className="flex items-center gap-2.5 select-none">
              <span className="btn-3d-primary inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-cobalt to-[#0E5CE6] text-white font-display text-sm font-bold tracking-tight">
                A
              </span>
              <span className="font-syne text-lg font-bold tracking-tight text-text-primary">
                Artem<span className="text-lime-accent">.</span>
              </span>
            </Link>
          )}
          {isCollapsed && (
            <Link to="/dashboard" className="flex items-center justify-center select-none" aria-label="Artem Dashboard">
              <span className="btn-3d-primary inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-cobalt to-[#0E5CE6] text-white font-display text-sm font-bold tracking-tight">
                A
              </span>
            </Link>
          )}
          <button
            onClick={onCollapse}
            className="hidden lg:flex p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-soft transition-colors"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            <ChevronLeft className={cn('h-4 w-4 transition-transform', isCollapsed && 'rotate-180')} />
          </button>
          <button
            onClick={onToggle}
            className="lg:hidden p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-soft transition-colors"
            aria-label="Close sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5" aria-label="Main navigation">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;

              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={() => { if (window.innerWidth < 1024) onToggle(); }}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-md text-body font-medium transition-colors duration-150 relative group border',
                      isCollapsed && 'justify-center px-0',
                      isActive
                        ? cn(item.activeCls, 'shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_0_rgba(0,0,0,0.35),0_8px_16px_-6px_rgba(0,0,0,0.45)]')
                        : 'border-transparent text-text-secondary hover:text-text-primary hover:bg-surface-hover hover:border-border/60',
                    )}
                    title={isCollapsed ? item.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {/* Active indicator */}
                    {isActive && (
                      <span className={cn('absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[55%] rounded-r-full', item.barCls)} />
                    )}
                    <Icon className={cn(
                      'h-[18px] w-[18px] shrink-0 transition-colors duration-150',
                      isActive ? item.iconCls : cn('opacity-70 group-hover:opacity-100', item.iconCls),
                    )} />
                    {!isCollapsed && <span>{item.label}</span>}
                    {isActive && item.path === '/ai-interview' && !isCollapsed && (
                      <span className="ml-auto inline-flex items-center gap-1 px-1.5 py-0.5 text-[0.625rem] font-mono uppercase font-semibold rounded bg-gradient-to-r from-cobalt to-[#0E5CE6] text-white">
                        AI
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Bottom */}
        {!isCollapsed && (
          <div className="p-4 border-t border-border">
            <div className="p-3 rounded-md bg-gradient-to-br from-cobalt/15 via-surface-soft to-cyan/10 border border-cyan/30">
              <p className="text-[11px] font-mono uppercase tracking-[0.12em] font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-lime-accent shrink-0" />
                <span className="text-gradient-cobalt-cyan">AI Interview Prep</span>
              </p>
              <p className="text-[0.6875rem] text-text-secondary mt-1">Voice rounds, code arena &amp; feedback</p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
};

export default Sidebar;
export { navItems };
