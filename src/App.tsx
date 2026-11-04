/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar, ActiveTab } from './components/layout/Sidebar';
import { AuthModal } from './components/auth/AuthModal';

import { StudioPage } from './pages/StudioPage';
import { DatabaseExplorerPage } from './pages/DatabaseExplorerPage';
import { SqlConsolePage } from './pages/SqlConsolePage';
import { QueryHistoryPage } from './pages/QueryHistoryPage';
import { AdminPage } from './pages/AdminPage';
import { DocsPage } from './pages/DocsPage';

const MainApp: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');

  // Shared state for navigation across studio and console
  const [activeNlQuery, setActiveNlQuery] = useState('Find each student name and their department HOD.');
  const [activeSql, setActiveSql] = useState('SELECT s.Name, d.DepartmentName, d.HOD FROM students s INNER JOIN departments d ON s.Department = d.DepartmentName ORDER BY s.Name ASC;');

  const handleNavigateToConsole = (sql: string) => {
    setActiveSql(sql);
    setActiveTab('console');
  };

  const handleNavigateToStudio = (nlQuery: string) => {
    setActiveNlQuery(nlQuery);
    setActiveTab('studio');
  };

  const getViewTitle = () => {
    switch (activeTab) {
      case 'studio': return 'NL Query Studio';
      case 'console': return 'SQL Editor & Console';
      case 'database': return 'Schema Visualizer & Catalog';
      case 'history': return 'Query Audit History';
      case 'admin': return 'System Access Control';
      case 'docs': return 'Engine Architecture & Grammar';
      default: return 'SQLGen Pro Studio';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Top Bar Contract */}
      <Navbar
        currentViewTitle={getViewTitle()}
        onNavigateTab={setActiveTab}
        activeTab={activeTab}
      />

      {/* Main Layout Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        {/* Viewport Content */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'studio' && (
              <StudioPage
                initialQuery={activeNlQuery}
                onNavigateToConsole={handleNavigateToConsole}
              />
            )}

            {activeTab === 'console' && (
              <SqlConsolePage initialSql={activeSql} />
            )}

            {activeTab === 'database' && (
              <DatabaseExplorerPage />
            )}

            {activeTab === 'history' && (
              <QueryHistoryPage
                onNavigateToStudio={handleNavigateToStudio}
                onNavigateToConsole={handleNavigateToConsole}
              />
            )}

            {activeTab === 'admin' && (
              <AdminPage />
            )}

            {activeTab === 'docs' && (
              <DocsPage />
            )}
          </div>
        </main>
      </div>

      {/* Auth & Profile Modal */}
      <AuthModal />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
