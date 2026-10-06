import { ArrowUpRight, ChevronDown, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/app/providers/AuthContext";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/shared/ui/shadcn/dropdown-menu";

export default function NavbarAccount({ onOpen }) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  if (!user) return <><Link to="/auth?mode=login" className="apex-nav-link" onClick={onOpen}>{t("navbar.login")}</Link><Link to="/auth?mode=signup" className="apex-join" onClick={onOpen}>{t("navbar.signup")}<ArrowUpRight size={15} aria-hidden="true" /></Link></>;
  const name = user.fullName || user.name || user.email || t("navbar.dashboard");
  return (
    <DropdownMenu modal={false} onOpenChange={(open) => { if (open) onOpen(); }}>
      <DropdownMenuTrigger asChild><button type="button" className="apex-account apex-nav-link" aria-label={t("navbar.account_label", { name })}><UserRound size={18} aria-hidden="true" /><span>{name}</span><ChevronDown size={14} aria-hidden="true" /></button></DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={16} collisionPadding={16} className="apex-utility-menu">
        <DropdownMenuLabel className="max-w-60 break-words">{name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/dashboard"><LayoutDashboard size={16} aria-hidden="true" />{t("navbar.dashboard")}</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={logout}><LogOut size={16} aria-hidden="true" />{t("navbar.logout")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
