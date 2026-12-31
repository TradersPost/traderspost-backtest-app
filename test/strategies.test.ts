// Each strategy on made-up bars: the same bars give the same trades, so what a change of a strategy does is seen here.
import { type Bar, backtest } from '@traderspost/engine'
import { expect, test } from 'vitest'
import { averages } from '../strategies/averages.ts'
import { breakout } from '../strategies/breakout.ts'
import { dips } from '../strategies/dips.ts'
import { STRATEGIES } from '../strategies/index.ts'

const HOUR = 3_600_000
/** A bar for each closing price, an hour apart. */
const barsOf = (closes: number[]): Bar[] =>
    closes.map((close, index) => {
        const open = closes[index - 1] ?? close

        return {
            time: index * HOUR,
            open,
            high: Math.max(open, close) + 0.5,
            low: Math.min(open, close) - 0.5,
            close,
            volume: 1_000,
        }
    })
/** Prices from one to another, a step for each bar. */
const go = (from: number, to: number, bars: number) =>
    Array.from(
        { length: bars },
        (_, index) => from + ((to - from) * (index + 1)) / bars,
    )
const options = { instrument: { symbol: 'TEST' } }

test('two averages: in when it turns up, out when it turns down', () => {
    const bars = barsOf([
        ...go(120, 100, 60),
        ...go(100, 160, 60),
        ...go(160, 120, 40),
    ])
    const { trades, open } = backtest(averages, bars, options)

    expect(trades).toHaveLength(1)
    expect(open).toHaveLength(0)
    expect(trades[0]).toMatchObject({ side: 'long' })
    expect(trades[0]?.net).toBeGreaterThan(0)
})

test('two averages: also short, when it may', () => {
    const bars = barsOf([...go(100, 130, 60), ...go(130, 90, 60)])
    const { open } = backtest(averages, bars, {
        ...options,
        inputs: { sides: 'long and short', stopLoss: 0 },
    })

    expect(open).toMatchObject([{ side: 'short' }])
})

test('breakout: gets in above the highest price, and out behind the best one', () => {
    const flat = Array.from({ length: 60 }, (_, index) => 100 + (index % 2))
    const { trades } = backtest(
        breakout,
        barsOf([...flat, ...go(101, 140, 40), ...go(140, 110, 20)]),
        options,
    )

    expect(trades).toHaveLength(1)
    expect(trades[0]?.entry.price).toBeCloseTo(101.51, 2)
    expect(trades[0]?.exit?.price).toBeGreaterThan(125)
})

test('dips: buys a fall in a rising market, and not in a falling one', () => {
    const up = barsOf([
        ...go(100, 200, 120),
        ...go(200, 190, 4),
        ...go(190, 210, 6),
    ])
    expect(backtest(dips, up, options).trades).toMatchObject([{ side: 'long' }])

    expect(backtest(dips, barsOf(go(200, 100, 200)), options).fills).toEqual([])
})

test('every strategy has a name of its own', () => {
    const names = STRATEGIES.map(({ name }) => name)
    expect(new Set(names).size).toBe(names.length)
})
