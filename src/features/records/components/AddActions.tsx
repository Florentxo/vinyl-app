import { Plus, ScanLine } from "lucide-react"

import { colors } from "../../../theme"
import { aboveTabBar } from "../../../shared/layoutMetrics"

interface AddActionsProps {
  variant: "header" | "floating"
  onScan: () => void
  onAdd: () => void
}

export default function AddActions({ variant, onScan, onAdd }: AddActionsProps) {
  if (variant === "floating") {
    return (
      <>
        <button onClick={onScan} style={scanFabStyle} aria-label="Scan a record"><ScanLine size={24} aria-hidden="true" /></button>
        <button onClick={onAdd} style={addFabStyle} aria-label="Add a vinyl">+</button>
      </>
    )
  }

  return (
    <div style={{ display: "flex", gap: "8px", marginLeft: "auto", alignSelf: "center" }}>
      <button type="button" onClick={(event) => { event.stopPropagation(); onScan() }} style={scanButtonStyle}>
        <ScanLine aria-hidden="true" size={16} /> Scan
      </button>
      <button type="button" onClick={(event) => { event.stopPropagation(); onAdd() }} style={addButtonStyle}>
        <Plus aria-hidden="true" size={16} /> Add a vinyl
      </button>
    </div>
  )
}

const scanButtonStyle = {
  display: "flex",
  alignItems: "center",
  gap: "6px",
  padding: "9px 16px",
  border: `1px solid ${colors.accent}`,
  borderRadius: "20px",
  background: "transparent",
  color: colors.accent,
  fontSize: "14px",
  cursor: "pointer",
}

const addButtonStyle = {
  display: "flex",
  alignItems: "center",
  gap: "6px",
  marginLeft: "auto",
  alignSelf: "center",
  padding: "9px 16px",
  border: "none",
  borderRadius: "20px",
  background: colors.accent,
  color: "#fff",
  fontSize: "14px",
  cursor: "pointer",
}

const fabBase = {
  position: "fixed" as const,
  right: "12px",
  width: "56px",
  height: "56px",
  borderRadius: "50%",
  border: "none",
  cursor: "pointer",
  zIndex: 99,
  boxShadow: `0 4px 12px ${colors.textPrimary}66`,
}

const scanFabStyle = {
  ...fabBase,
  bottom: aboveTabBar(81),
  background: colors.accent,
  color: "#fff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
}

const addFabStyle = {
  ...fabBase,
  bottom: aboveTabBar(15),
  background: colors.textPrimary,
  color: colors.card,
  fontSize: "28px",
}
