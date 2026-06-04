import { useEffect, useState } from "react";
import { AppSidebar } from "./AppSidebar";
import { Outlet } from "react-router-dom";

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('ui.sidebar.open') : null;
    if (stored != null) setSidebarOpen(stored === '1');
  }, []);

  useEffect(() => {
    try { localStorage.setItem('ui.sidebar.open', sidebarOpen ? '1' : '0'); } catch {}
  }, [sidebarOpen]);

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar container that collapses to a slim rail */}
      <div className={`relative transition-[width] duration-300 ${sidebarOpen ? 'w-60' : 'w-10'}`}> 
        <div className={`absolute inset-0`}>
          <AppSidebar collapsed={!sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 overflow-auto p-6 relative">
        <Outlet />
      </div>
    </div>
  );
}
