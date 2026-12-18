export const LIST_COVER_SIZE = 56
export const LIST_COLUMN_GAP = 16

// Shared by the column header and every row so the columns stay aligned.
// The title column takes the spare width so wide screens are used.
export const LIST_COLUMNS = `${LIST_COVER_SIZE}px minmax(0, 1fr) 64px minmax(0, 190px)`
export const LIST_ROW_PADDING_LEFT = 12
export const LIST_ROW_PADDING_RIGHT = 44

// Compact rows drop the cover and put album and artist in their own columns.
export const COMPACT_COLUMNS = "minmax(0, 1.2fr) minmax(0, 1fr) 64px minmax(0, 190px)"
export const COMPACT_COLUMNS_NARROW = "minmax(0, 1fr) minmax(0, 1fr)"
// Nested album rows on phones, where the artist is named by the row above.
export const COMPACT_COLUMNS_NARROW_NO_ARTIST = "minmax(0, 1fr) auto"
export const COMPACT_ROW_PADDING_Y = 6

// Fixed so a sticky group header can sit right below the column header.
export const LIST_HEADER_HEIGHT = 32
