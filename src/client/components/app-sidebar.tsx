import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next"; // ✅ Tərcümə
import {
  LayoutDashboard,
  Dumbbell,
  Utensils,
  LineChart,
  ShoppingBag,
  Settings,
  LogOut,
  User,
  Zap,
  Activity,
  PanelLeftClose,
  Home,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/shared/ui/shared/sidebar";

import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/shared/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/shared/dropdown-menu";

import { useLocation, Link } from "react-router-dom";
import { useAuth } from "@/client/features/auth/model/AuthContext";

// ✅ Menu item type
type NavItem = {
  title: string;
  url: string;
  icon: LucideIcon;
};

// ✅ util: trailing slash problemlərini aradan qaldırır
const normalizePath = (p?: string): string => {
  if (!p) return "/";
  const clean = p.replace(/\/+$/, "");
  return clean === "" ? "/" : clean;
};

// ✅ nested route-lar üçün active logic
const isRouteActive = (currentPath: string, itemUrl: string): boolean => {
  const cur = normalizePath(currentPath);
  const url = normalizePath(itemUrl);

  // dashboard ana səhifəsi (dəqiq match)
  if (url === "/dashboard") return cur === "/dashboard";

  // nested route-lar: /dashboard/store/** , /dashboard/progress/** və s.
  return cur === url || cur.startsWith(url + "/");
};

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
  const { t } = useTranslation();
  const location = useLocation();
  const currentPath = location?.pathname || "/";

  const { toggleSidebar, isMobile } = useSidebar();
  const { user, logout } = useAuth();

  // ✅ Dinamik Menyu Data (Tərcümə ilə birlikdə)
  const navData = React.useMemo(() => ({
    main: [
      { title: t("dashboard.sidebar.overview"), url: "/dashboard", icon: LayoutDashboard },
      { title: t("dashboard.sidebar.my_routine"), url: "/dashboard/routines", icon: Activity },
      { title: t("dashboard.sidebar.my_exercises"), url: "/dashboard/exercises", icon: Dumbbell },
    ],
    analytics: [
      { title: t("dashboard.sidebar.diet"), url: "/dashboard/diet", icon: Utensils },
      { title: t("dashboard.sidebar.progress"), url: "/dashboard/progress", icon: LineChart },
    ],
    other: [
      { title: t("dashboard.sidebar.store"), url: "/dashboard/store", icon: ShoppingBag },
      { title: t("dashboard.sidebar.settings"), url: "/dashboard/settings", icon: Settings },
    ],
  }), [t]);

  // ✅ User safe mapping (name/fullName fərqini də handle edir)
  const fullName = (user as any)?.fullName ?? (user as any)?.name ?? "Guest User";
  const email = (user as any)?.email ?? "guest@apex.com";
  const initials = fullName ? String(fullName).charAt(0).toUpperCase() : "G";

  return (
    <Sidebar
      collapsible="icon"
      className="border-r border-zinc-200 dark:border-white/5 bg-white dark:bg-[#0a0a0a] md:!relative fixed inset-y-0 z-50 transition-colors duration-300"
      {...props}
    >
      <SidebarContent className="gap-2 px-3 pt-3 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {/* LOGO & TOGGLE */}
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                size="lg"
                onClick={toggleSidebar}
                className="group data-[state=open]:bg-zinc-100 dark:data-[state=open]:bg-white/5 hover:bg-zinc-100 dark:hover:bg-white/10 transition-all duration-300 rounded-xl mb-4 border border-transparent hover:border-zinc-200 dark:hover:border-white/5"
                tooltip={t("dashboard.sidebar.toggle_sidebar") || "Toggle Sidebar"}
              >
                {/* Hibrid Accent Rəngi */}
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-lime-500 dark:bg-[#D4F458] text-white dark:text-black shadow-sm dark:shadow-[0_0_12px_rgba(212,244,88,0.4)] transition-transform group-hover:scale-105">
                  <Zap className="size-5 font-black fill-current" />
                </div>

                <div className="flex flex-1 items-center justify-between text-left leading-tight group-data-[collapsible=icon]:hidden pl-1">
                  <div>
                    <span className="block font-black text-lg tracking-tight text-zinc-900 dark:text-white">
                      APEX
                    </span>
                    <span className="block text-[9px] font-bold text-lime-600 dark:text-[#D4F458] tracking-[0.25em] uppercase">
                      Pro Fitness
                    </span>
                  </div>

                  {!isMobile && (
                    <PanelLeftClose className="size-4 text-zinc-400 hover:text-zinc-900 dark:text-gray-500 dark:hover:text-white transition-colors" />
                  )}
                </div>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>

        {/* MENUS */}
        <SidebarGroup>
          <SidebarMenu className="gap-1">
            {navData.main.map((item) => (
              <MenuItem key={item.title} item={item} currentPath={currentPath} />
            ))}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <div className="px-2 py-1.5 text-[10px] font-bold text-zinc-400 dark:text-neutral-600 uppercase tracking-widest group-data-[collapsible=icon]:hidden">
            {t("dashboard.sidebar.analytics")}
          </div>
          <SidebarMenu className="gap-1">
            {navData.analytics.map((item) => (
              <MenuItem key={item.title} item={item} currentPath={currentPath} />
            ))}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarGroup>
          <div className="px-2 py-1.5 text-[10px] font-bold text-zinc-400 dark:text-neutral-600 uppercase tracking-widest group-data-[collapsible=icon]:hidden">
            {t("dashboard.sidebar.general")}
          </div>
          <SidebarMenu className="gap-1">
            {navData.other.map((item) => (
              <MenuItem key={item.title} item={item} currentPath={currentPath} />
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      {/* FOOTER - USER PROFILE */}
      <SidebarFooter className="p-3 pb-4 gap-2 border-t border-zinc-100 dark:border-transparent">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip={t("dashboard.sidebar.back_to_website")}
              className="hover:bg-zinc-100 dark:hover:bg-white/10 hover:text-zinc-900 dark:hover:text-white text-zinc-500 dark:text-gray-400 h-10 rounded-lg transition-colors"
            >
              <Link to="/">
                <Home className="size-4.5" />
                <span>{t("dashboard.sidebar.back_to_website")}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>

          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size="lg"
                  className="h-12 data-[state=open]:bg-zinc-100 dark:data-[state=open]:bg-white/5 hover:bg-zinc-100 dark:hover:bg-white/5 transition-all duration-300 rounded-xl border border-transparent hover:border-zinc-200 dark:hover:border-white/5"
                >
                  <Avatar className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-white/10">
                    <AvatarImage src="" alt={fullName} />
                    <AvatarFallback className="rounded-lg bg-lime-500 dark:bg-[#D4F458] text-white dark:text-black font-bold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>

                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-bold text-zinc-900 dark:text-white">
                      {fullName}
                    </span>
                    <span className="truncate text-xs text-zinc-500 dark:text-gray-500">
                      {email}
                    </span>
                  </div>

                  <Settings className="ml-auto size-4 text-zinc-400 dark:text-gray-600 group-data-[collapsible=icon]:hidden" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-xl bg-white dark:bg-neutral-900 border-zinc-200 dark:border-white/10 text-zinc-900 dark:text-white shadow-lg"
                side="bottom"
                align="end"
                sideOffset={4}
              >
                <DropdownMenuItem className="focus:bg-zinc-100 dark:focus:bg-white/10 cursor-pointer">
                  <User className="mr-2 h-4 w-4" /> {t("dashboard.sidebar.account")}
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={logout}
                  className="text-red-600 dark:text-red-500 focus:bg-red-50 dark:focus:bg-red-500/10 cursor-pointer"
                >
                  <LogOut className="mr-2 h-4 w-4" /> {t("dashboard.sidebar.logout")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

function MenuItem({ item, currentPath }: { item: NavItem; currentPath: string }) {
  const active = isRouteActive(currentPath, item.url);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={active}
        tooltip={item.title}
        className={`relative h-10 text-sm font-medium transition-all duration-200 rounded-lg group ${
          active
            ? "bg-lime-50 dark:bg-[#D4F458]/10 text-lime-700 dark:text-[#D4F458]"
            : "text-zinc-500 dark:text-gray-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5"
        }`}
      >
        <Link to={item.url} className="flex items-center gap-3 px-2">
          {active && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-lime-600 dark:bg-[#D4F458] rounded-r-full shadow-sm dark:shadow-[0_0_8px_#D4F458]" />
          )}

          <item.icon
            className={`size-4.5 transition-transform group-hover:scale-110 ${
              active
                ? "text-lime-600 dark:text-[#D4F458] drop-shadow-none dark:drop-shadow-[0_0_5px_rgba(212,244,88,0.5)]"
                : "text-zinc-400 dark:text-gray-500 group-hover:text-zinc-600 dark:group-hover:text-gray-300"
            }`}
          />

          <span className="truncate">{item.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}