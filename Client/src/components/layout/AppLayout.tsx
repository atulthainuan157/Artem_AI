import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { routeTransition } from '@/lib/motion';
import Sidebar, { navItems } from './Sidebar';
import TopBar from './TopBar';
import BottomNav from './BottomNav';
import { ToastContainer } from '@/components/ui/Toast';

const AppLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const location = useLocation();

  return (
    <div className="workspace flex h-screen overflow-hidden bg-background">

      {/* Responsive Sidebar (desktop sticky & mobile slide-out drawer) */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        isCollapsed={sidebarCollapsed}
        onCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar title={navItems.find(item => item.path === location.pathname)?.label} onMenuClick={() => setSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto pb-20 lg:pb-6">
          <div className="workspace-inner">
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

