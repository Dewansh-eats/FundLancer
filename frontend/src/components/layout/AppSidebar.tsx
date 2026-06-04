import { Home, Calculator, TrendingUp, FolderKanban, FileText } from "lucide-react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useLocation, Link } from "react-router-dom";
import BrandLogo from "@/components/brand/BrandLogo";

const sidebarItems = [
  { icon: Home, label: "Home", path: "/app" },
  { icon: Calculator, label: "Create pricing", path: "/app/pricing" },
  { icon: TrendingUp, label: "Market analysis", path: "/app/market" },
  { icon: FolderKanban, label: "Projects", path: "/app/projects" },
  { icon: FileText, label: "Invoice generator", path: "/app/invoices" },
];

function SidebarLogo({ collapsed, to }: { collapsed: boolean; to: string }) {
  if (collapsed) return null;
  return <BrandLogo to={to} showWordmark className="text-sidebar-foreground" />;
}

export function AppSidebar({ collapsed = false, onToggle }: { collapsed?: boolean; onToggle?: () => void }) {
  const location = useLocation();
  const isLoggedIn = !!localStorage.getItem("access_token");

  return (
    <div className="w-full h-screen bg-sidebar-background border-r border-sidebar-border flex flex-col relative">
      <div className={cn("flex items-center", collapsed ? "justify-center p-2" : "justify-between p-4") }>
        <SidebarLogo collapsed={collapsed} to={isLoggedIn ? "/app" : "/intro"} />
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-muted"
          onClick={() => onToggle?.()}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </Button>
      </div>
      
      <nav className={cn("flex-1 px-2 space-y-2", collapsed && "px-1") }>
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link key={item.path} to={item.path}>
              <Button
                variant="ghost"
                className={cn(
                  "w-full gap-3 py-4 text-left font-medium",
                  collapsed ? "justify-center px-0" : "justify-start",
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground"
                    : "hover:bg-muted"
                )}
              >
                <div className="p-2 rounded-lg">
                  <Icon className="h-5 w-5" />
                </div>
                {!collapsed && item.label}
              </Button>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
