export const colors = {
  bg: "#F2E9DC",
  bgSecondary: "#E8DCC8",
  card: "#FBF3E8",
  cardHover: "#F5EBDC",
  border: "#E5D8C4",
  borderStrong: "#D9CBB6",
  cover: "#EADFCD",

  textPrimary: "#3A2E22",
  textSecondary: "#9C8E7C",
  textTertiary: "#B3A38E",
  textMuted: "#6B5D4D",

  accent: "#C1502E",
  accentBg: "#C1502E1A",
  favorite: "#D9A23B",

  danger: "#B25B4F",
}

const toVariableName = (key: string) => `--color-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`

// Exposes every color as a CSS variable (bgSecondary -> --color-bg-secondary) so stylesheets share this palette.
export function applyThemeVariables(root: HTMLElement = document.documentElement) {
  for (const [key, value] of Object.entries(colors)) root.style.setProperty(toVariableName(key), value)
}