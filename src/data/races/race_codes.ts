export const RACES = {
    TIEFLING: "tiefling",
} as const

export const RACE_CODES = Object.values(RACES)

export type RaceCode = typeof RACE_CODES[number]