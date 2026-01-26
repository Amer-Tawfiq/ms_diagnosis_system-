import { Link, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Users, 
  Activity, 
  FileText, 
  Settings, 
  LogOut,
  Menu,
  Shield
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { AuthService } from "@/services/api";

export function Sidebar() {
  const [location] = useLocation();
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const user = AuthService.getCurrentUser();
    setIsAdmin(user?.role === 'Admin');
  }, []);

  const navItems = [
    { href: "/dashboard", icon: LayoutDashboard, label: "dashboard" },
    { href: "/patients", icon: Users, label: "patients" },
    { href: "/diagnosis", icon: Activity, label: "diagnosis" },
    { href: "/reports", icon: FileText, label: "reports" },
    { href: "/settings", icon: Settings, label: "settings" },
  ];

  if (isAdmin) {
    navItems.splice(4, 0, { href: "/users", icon: Shield, label: "Users Management" });
  }

  const handleLogout = () => {
    AuthService.logout();
  };

  return (
    <aside 
      className={cn(
        "h-screen bg-sidebar border-r border-sidebar-border transition-all duration-300 flex flex-col sticky top-0 z-30",
        collapsed ? "w-20" : "w-64"
      )}
    >
      <div className="p-6 flex items-center justify-between">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <img src="/images/logo.png" alt="NeuroScan" className="w-8 h-8" />
            <span className="font-bold text-xl text-sidebar-foreground tracking-tight">
              NeuroScan
            </span>
          </div>
        )}
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => setCollapsed(!collapsed)}
          className={cn("ml-auto", collapsed && "mx-auto")}
        >
          <Menu className="h-5 w-5" />
        </Button>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-2">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group cursor-pointer",
              isActive 
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md shadow-sidebar-primary/20" 
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              collapsed && "justify-center px-2"
            )}>
                <item.icon className={cn("h-5 w-5", isActive && "animate-pulse")} />
                {!collapsed && (
                  <span className="font-medium">{item.label === "Users Management" ? item.label : t(item.label)}</span>
                )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        <div onClick={handleLogout} className={cn(
          "flex items-center gap-3 px-4 py-3 rounded-xl text-destructive hover:bg-destructive/10 transition-colors cursor-pointer",
          collapsed && "justify-center px-2"
        )}>
            <LogOut className="h-5 w-5" />
            {!collapsed && <span className="font-medium">{t("logout")}</span>}
        </div>
      </div>
    </aside>
  );
}
