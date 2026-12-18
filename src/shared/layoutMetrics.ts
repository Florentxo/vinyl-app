// Mirror --tab-bar-height and --safe-bottom in index.css so inline styles offset from the same values.
// Space reserved at the bottom of the screen by the home indicator on notched phones (0 elsewhere).
export const SAFE_AREA_BOTTOM = "var(--safe-bottom)"

// Distance from the bottom of the screen to the top of the mobile tab bar, plus `extra` px.
export const aboveTabBar = (extra = 0) => `calc(var(--tab-bar-height) + ${SAFE_AREA_BOTTOM} + ${extra}px)`

// Padding that keeps content `base` px from the screen edge without sliding under the home indicator.
export const paddingAboveSafeArea = (base: number) => `calc(${base}px + ${SAFE_AREA_BOTTOM})`
