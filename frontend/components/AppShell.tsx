import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  Calendar,
  LayoutDashboard,
  LogOut,
  Target,
  Users,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Menu,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AppRole } from "@/lib/auth";
import { TransparentLogo } from "@/components/ui/TransparentLogo";

import { useQuery } from "@tanstack/react-query";

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; exact?: boolean };

const adminNav: NavItem[] = [
  { to: "/admin/section-record", label: "Trial Record & Tracking", icon: ClipboardList },
  { to: "/admin/subjects", label: "Subjects", icon: Users },
];

const subjectNav: NavItem[] = [{ to: "/me", label: "My Application", icon: Users, exact: true }];

export function AppShell({ children, role }: { children: ReactNode; role: AppRole }) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s?.location?.pathname ?? "" });
  const nav = role === "admin" ? adminNav : subjectNav;
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const { data: pendingCount = 0 } = useQuery({
    queryKey: ["pending-subjects-count"],
    enabled: role === "admin",
    queryFn: async () => {
      const { count } = await supabase
        .from("subjects")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending");
      return count ?? 0;
    },
    refetchInterval: 10000,
  });

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-transparent">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "h-full border-r bg-sidebar text-sidebar-foreground hidden md:flex flex-col transition-all duration-300 ease-in-out shrink-0",
          collapsed ? "w-[68px]" : "w-60",
        )}
      >
        <div
          className={cn(
            "px-4 py-5 border-b border-sidebar-border flex items-center justify-between",
            collapsed ? "justify-center" : "",
          )}
        >
          <div className="flex items-center gap-2.5">
            <TransparentLogo
              src="/logo-white.jpg"
              alt="SubTrack Logo"
              className="size-8 object-contain shrink-0"
              color="#00A0A9"
            />
            {!collapsed && (
              <div className="animate-in fade-in duration-200">
                <div className="text-xs font-bold leading-tight text-[#00A0A9] tracking-wide">
                  SubTrack
                </div>
                <div className="text-[9px] text-muted-foreground leading-tight font-medium">
                  Research Support
                </div>
              </div>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "size-7 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer hidden md:flex",
              collapsed ? "mt-2" : "",
            )}
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          </Button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {nav.map((item) => {
            const active = item.exact
              ? pathname === item.to
              : Boolean(pathname && pathname.startsWith(item.to));
            const Icon = item.icon;
            const isSubjectsLink = item.to === "/admin/subjects";
            const showBadge = isSubjectsLink && pendingCount > 0;

            return (
              <Link
                key={item.to}
                to={item.to}
                title={item.label}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm transition relative group",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60",
                  collapsed ? "justify-center px-0" : "",
                )}
              >
                <div className="relative">
                  <Icon className="size-4 shrink-0" />
                  {collapsed && showBadge && (
                    <span className="absolute -top-1 -right-1 size-2 bg-amber-500 rounded-full border border-sidebar shrink-0 animate-pulse" />
                  )}
                </div>
                {!collapsed && (
                  <span className="animate-in fade-in duration-200">{item.label}</span>
                )}
                {!collapsed && showBadge && (
                  <span className="ml-auto bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 flex items-center justify-center min-w-[20px] h-[20px] animate-pulse">
                    {pendingCount}
                  </span>
                )}
                {collapsed && (
                  <div className="absolute left-full ml-2 px-2 py-1 bg-popover text-popover-foreground text-xs rounded border shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                    {item.label}
                  </div>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border space-y-2">
          <Button
            variant="ghost"
            size={collapsed ? "icon" : "sm"}
            className={cn(
              "w-full justify-start cursor-pointer",
              collapsed ? "justify-center p-0 size-8 mx-auto flex" : "",
            )}
            onClick={signOut}
            title="Sign out"
          >
            <LogOut className="size-4 shrink-0" />
            {!collapsed && <span className="ml-3 animate-in fade-in duration-200">Sign out</span>}
          </Button>
          {!collapsed && (
            <div className="text-[11px] text-muted-foreground px-2 animate-in fade-in duration-200">
              Signed in as <span className="font-medium text-foreground">{role}</span>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Sidebar Navigation Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-background/80 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar Navigation Drawer */}
      <aside
        className={cn(
          "fixed top-0 bottom-0 left-0 w-64 border-r bg-sidebar text-sidebar-foreground flex flex-col z-50 transition-transform duration-300 ease-in-out md:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="px-5 py-5 border-b border-sidebar-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <TransparentLogo
              src="/logo-white.jpg"
              alt="SubTrack Logo"
              className="size-8 object-contain shrink-0"
              color="#00A0A9"
            />
            <div className="animate-in fade-in duration-200">
              <div className="text-xs font-bold leading-tight text-[#00A0A9] tracking-wide">
                SubTrack
              </div>
              <div className="text-[9px] text-muted-foreground leading-tight font-medium">
                Research Support
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground shrink-0 cursor-pointer"
            onClick={() => setMobileOpen(false)}
          >
            <X className="size-4" />
          </Button>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {nav.map((item) => {
            const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
            const Icon = item.icon;
            const isSubjectsLink = item.to === "/admin/subjects";
            const showBadge = isSubjectsLink && pendingCount > 0;

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition relative group",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60",
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
                {showBadge && (
                  <span className="ml-auto bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                    {pendingCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border space-y-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start cursor-pointer"
            onClick={signOut}
          >
            <LogOut className="size-4 shrink-0" />
            <span className="ml-3">Sign out</span>
          </Button>
          <div className="text-[11px] text-muted-foreground px-2">
            Signed in as <span className="font-medium text-foreground">{role}</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area Wrapper */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Mobile Header Bar */}
        <header className="h-14 border-b bg-background flex items-center justify-between px-4 shrink-0 md:hidden">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen(true)}
              className="size-8 cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <Menu className="size-5" />
            </Button>
            <TransparentLogo
              src="/logo-white.jpg"
              alt="SubTrack Logo"
              className="size-6 object-contain shrink-0"
              color="#00A0A9"
            />
            <span className="text-xs font-bold text-[#00A0A9] tracking-wide">SubTrack</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            className="size-8 cursor-pointer text-muted-foreground hover:text-foreground"
            title="Sign out"
          >
            <LogOut className="size-4" />
          </Button>
        </header>

        {/* Scrollable Children view */}
        <main className="flex-1 h-full overflow-y-auto min-w-0 bg-background/50">
          <div className="max-w-7xl mx-auto px-4 py-5 md:px-8 md:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
