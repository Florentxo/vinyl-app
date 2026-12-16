import type { ReactNode } from "react"

import Sidebar from "./Sidebar"
import DetailsPanel from "./DetailsPanel"

import { useRecordsStore } from "../../features/records/store/recordsStore"
import { useIsMobile } from "../hooks/useIsMobile"
import { useOnlineStatus } from "../hooks/useOnlineStatus"
import { colors } from "../../theme"

interface LayoutProps {
  children: ReactNode
}

export default function Layout({ children }: LayoutProps) {
  const selectedRecord = useRecordsStore((state) => state.selectedRecord)
  const setSelectedRecord = useRecordsStore((state) => state.setSelectedRecord)
  const isMobile = useIsMobile()
  const online = useOnlineStatus()
  const showingSavedCopy = useRecordsStore((state) => state.offline)
  const showOfflineBanner = !online || showingSavedCopy

  return (
    <div style={{
      display: "flex",
      height: "100vh",
      background: colors.bg,
      overflow: "hidden",
      position: "relative",
    }}>
      {!isMobile && <Sidebar />}

      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {showOfflineBanner && (
          <div role="status" style={{ background: colors.textMuted, color: colors.card, fontSize: "13px", padding: "6px 12px", textAlign: "center", flexShrink: 0 }}>
            You are offline. Showing your saved collection; changes are disabled.
          </div>
        )}
        {children}
      </div>

      {selectedRecord && !isMobile && (
        <DetailsPanel onClose={() => setSelectedRecord(null)} />
      )}

      {isMobile && <Sidebar />}
    </div>
  )
}