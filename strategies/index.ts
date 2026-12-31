import type { Strategy } from '@traderspost/engine'
import { averages } from './averages.ts'
import { breakout } from './breakout.ts'
import { dips } from './dips.ts'

/** What can be chosen on the page, the first one to start with. Add your own here. */
export const STRATEGIES: [Strategy, ...Strategy[]] = [averages, breakout, dips]
