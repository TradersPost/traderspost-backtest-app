import { strategies } from 'virtual:traderspost-library'
import type { Strategy } from '@traderspost/engine'
import averages from './averages.ts'
import breakout from './breakout.ts'
import dips from './dips.ts'

/** What can be chosen on the page, the first one to start with. Add one here, or put its file in `library/strategies`. */
export const STRATEGIES: [Strategy, ...Strategy[]] = [
    averages,
    breakout,
    dips,
    ...Object.values(strategies),
]

/** The one that `?strategy=` in the address asks for, by its name or by that of its file in the library. */
export const strategyOf = (asked: string | null): Strategy =>
    STRATEGIES.find(({ name }) => name === asked) ??
    strategies[asked ?? ''] ??
    STRATEGIES[0]
