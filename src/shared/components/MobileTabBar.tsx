import { NavLink } from "react-router-dom"
import { LogOut } from "lucide-react"

import { navItems } from "./navItems"
import { useSignOut } from "../hooks/useSignOut"
import "./shell.css"

export default function MobileTabBar() {
  const handleSignOut = useSignOut()

  return (
    <nav aria-label="Main" className="tab-bar">
      {navItems.map(({ path, label, Icon }) => (
        <NavLink key={path} to={path} className="tab-bar__item">
          <Icon size={22} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
      <button type="button" onClick={handleSignOut} className="tab-bar__item">
        <LogOut size={22} aria-hidden="true" />
        Sign out
      </button>
    </nav>
  )
}
