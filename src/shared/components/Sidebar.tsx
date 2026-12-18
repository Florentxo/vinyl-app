import { useEffect, useState } from "react"
import { NavLink } from "react-router-dom"
import { LogOut, PanelLeftClose, PanelLeftOpen, Pencil } from "lucide-react"

import AppLogoDialog from "./AppLogoDialog"
import { navItems } from "./navItems"
import { useAuthStore } from "../../features/auth/store/authStore"
import { getAppLogoPath } from "../../features/auth/services/appLogo"
import { signPaths } from "../../features/records/services/recordPhotos"
import { useSidebarCollapsed } from "../hooks/useSidebarCollapsed"
import { useSignOut } from "../hooks/useSignOut"
import "./shell.css"

// Left sidebar for desktop and tablet; phones use MobileTabBar.
export default function Sidebar() {
  const { collapsed, canToggle, toggle } = useSidebarCollapsed()
  const user = useAuthStore((state) => state.user)
  const handleSignOut = useSignOut()
  const [logoDialogOpen, setLogoDialogOpen] = useState(false)
  const [signed, setSigned] = useState<{ path: string; url: string } | null>(null)
  const logoPath = getAppLogoPath(user)
  const logoUrl = signed && signed.path === logoPath ? signed.url : null

  useEffect(() => {
    if (!logoPath) return
    let cancelled = false
    // On failure the original logo stays visible.
    signPaths([logoPath])
      .then((urls) => { if (!cancelled && urls[logoPath]) setSigned({ path: logoPath, url: urls[logoPath] }) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [logoPath])

  // Collapsed items only show an icon, so they carry their name as label and tooltip.
  const collapsedLabel = (label: string) => collapsed ? { title: label, "aria-label": label } : {}

  return (
    <nav aria-label="Main" className={collapsed ? "sidebar sidebar--collapsed" : "sidebar"}>
      <div className="sidebar__logo">
        <img src={logoUrl ?? "/icon-192x192.png"} alt="Vinyl Collec'" />
        <button
          type="button"
          onClick={() => setLogoDialogOpen(true)}
          aria-label="Edit logo"
          title="Edit logo"
          className="sidebar__logo-edit"
        >
          <Pencil size={9} aria-hidden="true" />
        </button>
      </div>
      {logoDialogOpen && <AppLogoDialog logoUrl={logoUrl} onClose={() => setLogoDialogOpen(false)} />}

      {navItems.map(({ path, label, Icon }) => (
        <NavLink key={path} to={path} className="sidebar__item sidebar__link" {...collapsedLabel(label)}>
          <Icon size={18} aria-hidden="true" />
          {!collapsed && label}
        </NavLink>
      ))}

      <div className="sidebar__spacer" />

      {canToggle && (
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="sidebar__item"
        >
          {collapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
          {!collapsed && "Collapse"}
        </button>
      )}

      <button type="button" onClick={handleSignOut} className="sidebar__item" {...collapsedLabel("Sign out")}>
        <LogOut size={18} aria-hidden="true" />
        {!collapsed && "Sign out"}
      </button>
    </nav>
  )
}
