import { defineStrategy } from '@traderspost/engine'
import { atr, channel } from '@traderspost/engine/indicators'

export const breakout = defineStrategy({
    name: 'Breakout',
    description:
        'Waits above the highest price of the last bars, and follows the price up with a stop.',
    inputs: {
        bars: { kind: 'number', default: 40, min: 2 },
        trail: {
            kind: 'number',
            default: 4,
            min: 0.5,
            step: 0.5,
            label: 'Stop below the best price, in usual ranges',
        },
    },
    settings: { commission: { perOrder: 1 }, slippage: 1 },
    // What is open changes with each bar, so the desk is kept as a whole.
    start(desk) {
        const { inputs, orders } = desk
        const highest = channel(inputs.bars)
        const range = atr(14)

        return bar => {
            const { upper } = highest.next(bar)
            const usual = range.next(bar)
            if (desk.position.side !== null || !(upper > 0 && usual > 0)) {
                return
            }
            // It takes the place of the one from the bar before, as it has the same id.
            orders.enter('long', {
                stop: upper,
                trail: { by: { points: inputs.trail * usual } },
            })
        }
    },
})
