import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Home, 
  Sun, 
  CheckSquare, 
  Calendar, 
  Mail, 
  Bell, 
  BarChart2, 
  Cpu, 
  MessageSquare, 
  Settings,
  Sparkles
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen }) => {
  const menuItems = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Morning Brief', path: '/morning-brief', icon: Sun },
    { name: 'Tasks', path: '/tasks', icon: CheckSquare },
    { name: 'Calendar', path: '/calendar', icon: Calendar },
    { name: 'Emails', path: '/emails', icon: Mail },
    { name: 'Notifications', path: '/notifications', icon: Bell },
    { name: 'Analytics', path: '/analytics', icon: BarChart2 },
    { name: 'Automation', path: '/automation', icon: Cpu },
    { name: 'AI Assistant', path: '/ai-assistant', icon: MessageSquare },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside 
      className={`
        fixed top-0 left-0 z-40 h-screen w-64 
        border-r border-darkBorder dark:border-darkBorder light:border-lightBorder
        glass-panel dark:glass-panel light:glass-panel-light
        transition-transform duration-300 ease-in-out
        md:translate-x-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-6 border-b border-darkBorder dark:border-darkBorder light:border-lightBorder">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-tr from-brandViolet to-brandTeal text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="font-semibold text-lg tracking-wide bg-gradient-to-r from-violet-400 to-teal-400 bg-clip-text text-transparent">
            Aegis AI
          </span>
        </div>
        <button 
          onClick={() => setIsOpen(false)}
          className="p-1 rounded-md text-slate-400 hover:bg-slate-800/40 md:hidden"
        >
          &times;
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-4 py-4 overflow-y-auto h-[calc(100vh-4rem)]">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => `
                flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium
                transition-all duration-200 group
                ${isActive 
                  ? 'bg-gradient-to-r from-brandViolet/25 to-brandTeal/10 text-violet-300 border-l-2 border-brandViolet font-semibold' 
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/25'
                }
              `}
            >
              <Icon className="h-4.5 w-4.5 transition-transform duration-200 group-hover:scale-110" />
              {item.name}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;
