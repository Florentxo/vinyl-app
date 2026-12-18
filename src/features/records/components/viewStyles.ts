import { colors } from "../../../theme"

export const closeButtonStyle = {
  background: "none",
  border: "none",
  color: colors.textTertiary,
  fontSize: "20px",
  cursor: "pointer",
}

export const floatingPanelStyle = {
  position: "absolute" as const,
  top: "calc(100% + 4px)",
  left: 0,
  zIndex: 40,
  boxSizing: "border-box" as const,
  borderRadius: "10px",
  border: `1px solid ${colors.border}`,
  background: colors.card,
  boxShadow: "0 6px 20px rgba(0,0,0,0.4)",
}
