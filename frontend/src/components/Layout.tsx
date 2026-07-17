import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const getPageTitle = (pathname: string): string => {
    switch (pathname) {
      case '/':
        return 'Executive Overview';
      case '/morning-brief':
        return 'AI Morning Digest';
      case '/tasks':
        return 'Smart Task Kanban';
      case '/calendar':
        return 'Intelligent Calendar';
      case '/emails':
        return 'Autonomous Email Assistant';
      case '/notifications':
        return 'Activity Alerts & Logs';
      case '/analytics':
        return 'Productivity Analytics';
      case '/automation':
        return 'Workflow Automation Engine';
      case '/ai-assistant':
        return 'Executive AI Partner';
      case '/settings':
        return 'System Preferences';
      default:
        return 'Executive Assistant';
    }
  };

  const title = getPageTitle(location.pathname);

  return (
    <div className="min-h-screen bg-darkBg text-slate-100 dark:bg-darkBg dark:text-slate-100 light:bg-lightBg light:text-slate-900 transition-colors duration-300">
      {/* Sidebar navigation */}
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      {/* Main Content Area */}
      <div className="flex flex-col md:pl-64 min-h-screen">
        {/* Top Navbar */}
        <Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} title={title} />

        {/* Dashboard Pages */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
