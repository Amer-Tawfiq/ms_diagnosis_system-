import { useState } from "react";
import { useLocation, Link } from "wouter";
import { AuthService } from "@/services/api";
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  FileText,
  Settings,
  LogOut,
  Menu,
  UserCog,
  Brain
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useTranslation } from "react-i18next";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { t } = useTranslation();
  const user = AuthService.getCurrentUser();

  const handleLogout = () => {
    AuthService.logout();
  };

  const NavItem = ({ href, icon: Icon, label, active }: any) => (
    <Link href={href} className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 cursor-pointer ${active
        ? "bg-primary text-primary-foreground shadow-md"
        : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}>
      <Icon className="h-5 w-5" />
      <span className="font-medium">{label}</span>
    </Link>
  );

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar - Desktop */}
      <aside className={`hidden md:flex flex-col w-64 border-r border-border bg-card transition-all duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-64 absolute'}`}>
        <div className="p-6 border-b border-border flex items-center gap-3">
          <div className="h-10 w-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
            <Brain className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-none">MS-DIAG AI</h1>
            <p className="text-xs text-muted-foreground mt-1">AI Diagnosis System</p>
          </div>
        </div>

        <div className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
          <NavItem href="/dashboard" icon={LayoutDashboard} label={t('nav.dashboard')} active={location === "/dashboard"} />
          <NavItem href="/patients" icon={Users} label={t('nav.patients')} active={location === "/patients"} />
          <NavItem href="/diagnosis" icon={Stethoscope} label={t('nav.diagnosis')} active={location === "/diagnosis" || location === "/results"} />
          <NavItem href="/reports" icon={FileText} label={t('nav.reports')} active={location === "/reports"} />

          {(user?.role?.toLowerCase() === 'admin') && (
            <NavItem href="/users" icon={UserCog} label="User Management" active={location === "/users"} />
          )}

          <div className="pt-4 mt-4 border-t border-border">
            <NavItem href="/settings" icon={Settings} label={t('nav.settings')} active={location === "/settings"} />
          </div>
        </div>

        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-3 mb-4 px-2">
            <Avatar className="h-9 w-9 border border-border">
              <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`} />
              <AvatarFallback>{user?.username?.substring(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate">{user?.full_name}</p>
              <p className="text-xs text-muted-foreground truncate capitalize">{user?.role}</p>
            </div>
          </div>
          <Button variant="outline" className="w-full justify-start gap-2 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            <span>{t('nav.logout')}</span>
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
              <Menu className="h-5 w-5" />
            </Button>
            <h2 className="font-semibold text-lg hidden sm:block">
              {location === "/dashboard" && t('nav.dashboard')}
              {location === "/patients" && t('nav.patients')}
              {(location === "/diagnosis" || location === "/results") && t('nav.diagnosis')}
              {location === "/reports" && t('nav.reports')}
              {location === "/settings" && t('nav.settings')}
              {location === "/users" && "User Management"}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-muted/10">
          <div className="max-w-7xl mx-auto w-full animate-in fade-in duration-500">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Sidebar Sheet */}
      <Sheet open={!isSidebarOpen && window.innerWidth < 768} onOpenChange={(open) => setIsSidebarOpen(!open)}>
        <SheetContent side="left" className="p-0 w-72">
          {/* Same sidebar content for mobile */}
          <div className="h-full flex flex-col bg-card">
            <div className="p-6 border-b border-border flex items-center gap-3">
              <div className="h-10 w-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <Brain className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-bold text-lg leading-none">MS-DIAG AI</h1>
                <p className="text-xs text-muted-foreground mt-1">AI Diagnosis System</p>
              </div>
            </div>

            <div className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
              <NavItem href="/dashboard" icon={LayoutDashboard} label={t('nav.dashboard')} active={location === "/dashboard"} />
              <NavItem href="/patients" icon={Users} label={t('nav.patients')} active={location === "/patients"} />
              <NavItem href="/diagnosis" icon={Stethoscope} label={t('nav.diagnosis')} active={location === "/diagnosis" || location === "/results"} />
              <NavItem href="/reports" icon={FileText} label={t('nav.reports')} active={location === "/reports"} />

              {user?.role === 'admin' && (
                <NavItem href="/users" icon={UserCog} label="User Management" active={location === "/users"} />
              )}

              <div className="pt-4 mt-4 border-t border-border">
                <NavItem href="/settings" icon={Settings} label={t('nav.settings')} active={location === "/settings"} />
              </div>
            </div>

            <div className="p-4 border-t border-border">
              <div className="flex items-center gap-3 mb-4 px-2">
                <Avatar className="h-9 w-9 border border-border">
                  <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`} />
                  <AvatarFallback>{user?.username?.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                  <p className="text-sm font-medium truncate">{user?.full_name}</p>
                  <p className="text-xs text-muted-foreground truncate capitalize">{user?.role}</p>
                </div>
              </div>
              <Button variant="outline" className="w-full justify-start gap-2 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
                <span>{t('nav.logout')}</span>
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
