import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Sun, Moon, User as UserIcon, Shield } from 'lucide-react';
import { Logo } from '../common/Logo';

interface NavbarProps {
  currentViewTitle: string;
  onNavigateTab: (tab: any) => void;
  activeTab: string;
}

export const Navbar: React.FC<NavbarProps> = ({ currentViewTitle, onNavigateTab, activeTab }) => {
  const { user, theme, toggleTheme, loginAsDemoAdmin, loginAsDemoUser, logout, setAuthModalOpen } = useAuth();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800">
      {/* Zone 1: Single Brand Wordmark Element */}
      <div className="flex items-center gap-3 shrink-0">
        <Logo size="sm" />
        <span className="hidden sm:inline-block text-slate-300 dark:text-slate-700">|</span>
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate max-w-[200px]">
          {currentViewTitle}
        </span>
      </div>

      {/* Zone 2: Clean Single-Line Nav Links */}
      <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
        <button
          onClick={() => onNavigateTab('studio')}
          className={`hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'studio' ? 'text-blue-600 dark:text-blue-400 font-semibold' : ''}`}
        >
          NL Studio
        </button>
        <button
          onClick={() => onNavigateTab('console')}
          className={`hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'console' ? 'text-blue-600 dark:text-blue-400 font-semibold' : ''}`}
        >
          SQL Console
        </button>
        <button
          onClick={() => onNavigateTab('database')}
          className={`hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'database' ? 'text-blue-600 dark:text-blue-400 font-semibold' : ''}`}
        >
          Schema Visualizer
        </button>
        <button
          onClick={() => onNavigateTab('docs')}
          className={`hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap cursor-pointer ${activeTab === 'docs' ? 'text-blue-600 dark:text-blue-400 font-semibold' : ''}`}
        >
          Engine Architecture
        </button>
      </nav>

      {/* Zone 3: Actions, Role Selector & Profile */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Role Switcher */}
        <div className="hidden lg:flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium">
          <button
            onClick={loginAsDemoUser}
            className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${user?.role === 'user' ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            title="Switch to Data Analyst role"
          >
            Analyst
          </button>
          <button
            onClick={loginAsDemoAdmin}
            className={`px-2.5 py-1 rounded-md transition-colors whitespace-nowrap ${user?.role === 'admin' ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-xs font-semibold' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
            title="Switch to DB Administrator role"
          >
            DB Admin
          </button>
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
          aria-label="Toggle Theme"
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
        </button>

        {/* User Account / Profile */}
        {user ? (
          <div className="flex items-center gap-2">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                {user.name}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-end gap-1">
                {user.role === 'admin' && <Shield className="w-2.5 h-2.5 text-purple-600 dark:text-purple-400" />}
                <span className="capitalize">{user.role === 'admin' ? 'Administrator' : 'Analyst'}</span>
              </div>
            </div>
            <button
              onClick={logout}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 text-xs transition-colors whitespace-nowrap"
            >
              Sign Out
            </button>
          </div>
        ) : (
          <button
            onClick={() => setAuthModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};
