import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Settings, Unlock, Search, Cog } from "lucide-react";
import { CanAccess } from "ra-core";
import { Link, matchPath, useLocation } from "react-router-dom";
import { RefreshButton } from "@/components/admin/refresh-button";
import { ThemeModeToggle } from "@/components/admin/theme-mode-toggle";
import { UserMenu } from "@/components/admin/user-menu";
import { useUserMenu } from "@/hooks/user-menu-context";

import { useConfigurationContext } from "../root/ConfigurationContext";

const Header = () => {
  const { darkModeLogo, lightModeLogo, title } = useConfigurationContext();
  const location = useLocation();

  let currentPath: string | boolean = "/";
  if (matchPath("/", location.pathname)) {
    currentPath = "/";
  } else if (matchPath("/candidates/*", location.pathname)) {
    currentPath = "/candidates";
  } else if (matchPath("/contacts/*", location.pathname)) {
    currentPath = "/contacts";
  } else if (matchPath("/companies/*", location.pathname)) {
    currentPath = "/companies";
  } else if (matchPath("/deals/*", location.pathname)) {
    currentPath = "/deals";
  } else if (matchPath("/vacancies/*", location.pathname)) {
    currentPath = "/vacancies";
  } else if (matchPath("/admin-settings", location.pathname)) {
    currentPath = "/admin-settings";
  } else if (matchPath("/taxonomy", location.pathname)) {
    currentPath = "/taxonomy";
  } else {
    currentPath = false;
  }

  return (
    <nav className="flex-grow">
      <header className="bg-secondary">
        <div className="px-4">
          <div className="flex justify-between items-center flex-1">
            <Link
              to="/"
              className="flex items-center gap-2 text-secondary-foreground no-underline"
            >
              <img
                className="[.light_&]:hidden h-6"
                src={darkModeLogo}
                alt={title}
              />
              <img
                className="[.dark_&]:hidden h-6"
                src={lightModeLogo}
                alt={title}
              />
              <h1 className="text-xl font-semibold">{title}</h1>
            </Link>
            <div>
              <nav className="flex">
                <NavigationTab
                  label="Dashboard"
                  to="/"
                  isActive={currentPath === "/"}
                />
                <CanAccess resource="candidates" action="list">
                  <NavigationTab
                    label="Candidates"
                    to="/candidates"
                    isActive={currentPath === "/candidates"}
                  />
                </CanAccess>
                <NavigationTab
                  label="Contacts"
                  to="/contacts"
                  isActive={currentPath === "/contacts"}
                />
                <NavigationTab
                  label="Companies"
                  to="/companies"
                  isActive={currentPath === "/companies"}
                />
                <NavigationTab
                  label="Deals"
                  to="/deals"
                  isActive={currentPath === "/deals"}
                />
                <CanAccess resource="vacancies" action="list">
                  <NavigationTab
                    label="Vacancies"
                    to="/vacancies"
                    isActive={currentPath === "/vacancies"}
                  />
                </CanAccess>
                <CanAccess resource="admin_settings" action="list">
                  <NavigationTab
                    label="Settings"
                    to="/admin-settings"
                    isActive={currentPath === "/admin-settings"}
                  />
                </CanAccess>
              </nav>
            </div>
            <div className="flex items-center">
              <ThemeModeToggle />
              <RefreshButton />
              <UserMenu>
                <ConfigurationMenu />
                <CanAccess resource="matching" action="list">
                  <MatchingMenu />
                </CanAccess>
                <CanAccess resource="unlock_requests" action="list">
                  <UnlockRequestsMenu />
                </CanAccess>
                <CanAccess resource="admin_settings" action="list">
                  <AdminSettingsMenu />
                </CanAccess>
              </UserMenu>
            </div>
          </div>
        </div>
      </header>
    </nav>
  );
};

const NavigationTab = ({
  label,
  to,
  isActive,
}: {
  label: string;
  to: string;
  isActive: boolean;
}) => (
  <Link
    to={to}
    className={`px-6 py-3 text-sm font-medium transition-colors border-b-2 ${
      isActive
        ? "text-secondary-foreground border-secondary-foreground"
        : "text-secondary-foreground/70 border-transparent hover:text-secondary-foreground/80"
    }`}
  >
    {label}
  </Link>
);

const AdminSettingsMenu = () => {
  const { onClose } = useUserMenu() ?? {};
  return (
    <DropdownMenuItem asChild onClick={onClose}>
      <Link to="/admin-settings" className="flex items-center gap-2">
        <Cog /> Admin Settings
      </Link>
    </DropdownMenuItem>
  );
};

const ConfigurationMenu = () => {
  const { onClose } = useUserMenu() ?? {};
  return (
    <DropdownMenuItem asChild onClick={onClose}>
      <Link to="/settings" className="flex items-center gap-2">
        <Settings />
        My info
      </Link>
    </DropdownMenuItem>
  );
};

const MatchingMenu = () => {
  const { onClose } = useUserMenu() ?? {};
  return (
    <DropdownMenuItem asChild onClick={onClose}>
      <Link to="/matching" className="flex items-center gap-2">
        <Search />
        Matching
      </Link>
    </DropdownMenuItem>
  );
};

const UnlockRequestsMenu = () => {
  const { onClose } = useUserMenu() ?? {};
  return (
    <DropdownMenuItem asChild onClick={onClose}>
      <Link to="/unlock-requests" className="flex items-center gap-2">
        <Unlock />
        Unlock Requests
      </Link>
    </DropdownMenuItem>
  );
};

export default Header;
