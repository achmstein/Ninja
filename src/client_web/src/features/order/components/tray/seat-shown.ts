import { createContext } from 'react'
import type { MotionValue } from 'motion/react'

/** Whether a row's photo shows: only once the sheet is fully open, when its circle has landed on it */
export const SeatShown = createContext<MotionValue<number> | number>(1)
