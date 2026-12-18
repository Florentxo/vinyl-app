import type { ReactNode } from "react"

import Sidebar from "./Sidebar"
import MobileTabBar from "./MobileTabBar"
import DetailsPanel from "./DetailsPanel"

import { useRecordsStore } from "../../features/records/store/recordsStore"
import { useBreakpoint } from "../hooks/useBreakpoint"
import { useOnlineStatus } from "../hooks/useOnlineStatus"
import "./shell.css"

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const selectedRecord = useRecordsStore((state) => state.selectedRecord)
  const setSelectedRecord = useRecordsStore((state) => state.setSelectedRecord)
  const breakpoint = useBreakpoint()
  const online = useOnlineStatus()
  const showingSavedCopy = useRecordsStore((state) => state.offline)
  const showOfflineBanner = !online || showingSavedCopy
  const closeDetails = () => setSelectedRecord(null)

  return (
    <div className="app-shell">
      {breakpoint !== "mobile" && <Sidebar />}

      <div className="app-shell__main">
        {showOfflineBanner && (
          <div role="status" className="app-shell__offline">
            You are offline. Showing your saved collection; changes are disabled.
          </div>
        )}
        {children}
      </div>

      {selectedRecord && breakpoint === "desktop" && <DetailsPanel onClose={closeDetails} />}
      {selectedRecord && breakpoint === "tablet" && (
        <div className="app-shell__drawer">
          <DetailsPanel overlay onClose={closeDetails} />
        </div>
      )}

      {breakpoint === "mobile" && <MobileTabBar />}
    </div>
  )
}
