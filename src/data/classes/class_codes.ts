const CLASSES = {
    WARLOCK: "warlock",
} as const

export type ClassCode = typeof CLASSES[keyof typeof CLASSES]