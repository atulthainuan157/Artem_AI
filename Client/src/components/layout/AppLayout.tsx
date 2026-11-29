import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { routeTransition } from '@/lib/motion';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import BottomNav from './BottomNav';
import { ToastContainer } from '@/components/ui/Toast';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/practice': 'Practice Arena',
  '/ai-interview': 'AI Interview Studio',
  '/coding': 'Coding Arena',
  '/resume': 'Resume Analyzer',
  '/questions': 'Question Bank',
  '/progress': 'Progress & Analytics',
  '/roadmap': 'Career Roadmap',
  '/profile': 'Profile & Settings',
};

const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <div className="noise-overlay" aria-hidden="true" />

      {/* Responsive Sidebar (desktop sticky & mobile slide-out drawer) */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        isCollapsed={sidebarCollapsed}
        onCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar onMenuClick={() => setSidebarOpen(true)} title={pageTitle} />

        <main className="flex-1 overflow-y-auto pb-20 lg:pb-6">
          <div className="max-w-7xl mx-auto px-4 lg:px-6 py-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                variants={routeTransition}
                initial="initial"
                animate="animate"
                exit="exit"
                className="w-full"
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Mobile responsive bottom navigation bar */}
      <BottomNav />

      <ToastContainer />
    </div>
  );
};

export default AppLayout;

