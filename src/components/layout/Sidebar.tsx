import React from 'react';
import {
  Sparkles,
  Terminal,
  Database,
  History,
  BookOpen,
  ShieldCheck,
  Server,
  Layers
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export type ActiveTab = 'studio' | 'console' | 'database' | 'history' | 'docs' | 'admin';

interface SidebarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange }) => {
  const { user } = useAuth();

  const primaryViews = [
    {
      id: 'studio',
      label: 'NL Studio',
      icon: Sparkles,
      tag: '8 Stages',
      description: 'Natural language query compiler & pipeline'
    },
    {
      id: 'console',
      label: 'SQL Editor & Console',
      icon: Terminal,
      tag: 'Raw SQL',
      description: 'Direct SQL buffer & query execution'
    },
    {
      id: 'database',
      label: 'Schema Visualizer',
      icon: Database,
      tag: 'ERD & Catalog',
      description: 'Dynamic schema relations & table inspector'
    }
  ];

  const secondaryViews = [
    { id: 'history', label: 'Query Audit History', icon: History },
    { id: 'docs', label: 'Engine Architecture', icon: BookOpen },
    { id: 'admin', label: 'System Access Control', icon: ShieldCheck, adminOnly: true }
  ];

  return (
    <aside className="w-64 shrink-0 bg-slate-900 border-r border-slate-800 text-slate-300 flex flex-col justify-between h-[calc(100vh-57px)]">
      {/* Navigation Group */}
      <div className="p-3 space-y-4 overflow-y-auto">
        {/* Core Primary Workspaces */}
        <div>
          <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Core Workspaces
          </div>
          <div className="space-y-1 mt-1">
            {primaryViews.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id as ActiveTab)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs font-semibold'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.tag && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                          isActive
                            ? 'bg-blue-700 text-blue-100'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {item.tag}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Secondary Operations */}
        <div>
          <div className="px-3 py-1.5 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Operations & Reference
          </div>
          <div className="space-y-1 mt-1">
            {secondaryViews.map((item) => {
              if (item.adminOnly && user?.role !== 'admin') {
                return null;
              }

              const Icon = item.icon;
              const isActive = activeTab === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id as ActiveTab)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-500'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Database Catalog Status Card */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60">
        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 text-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-emerald-400" />
              SQLite Catalog
            </span>
            <span className="font-mono text-[10px] text-emerald-400 font-bold">
              CONNECTED
            </span>
          </div>
          <div className="text-[11px] text-slate-400 flex items-center justify-between mt-1 pt-1 border-t border-slate-800/80 font-mono">
            <span>Relations Active</span>
            <span className="text-slate-300">WAL Mode ON</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
