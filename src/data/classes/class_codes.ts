export const CLASSES = {
    WARLOCK: "warlock",
} as const

export const CLASS_CODES = Object.values(CLASSES)

export type ClassCode = typeof CLASS_CODES[number]