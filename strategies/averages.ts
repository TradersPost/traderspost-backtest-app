import { defineStrategy } from '@traderspost/engine'
import { atr, cross, ema } from '@traderspost/engine/indicators'

export const averages = defineStrategy({
    name: 'Two averages',
    description:
        'Buys when the fast average goes above the slow one, and gets out when it falls back.',
    inputs: {
        fast: { kind: 'number', default: 9, min: 1 },
        slow: { kind: 'number', default: 21, min: 1 },
        sides: {
            kind: 'choice',
            default: 'long only',
            choices: ['long only', 'long and short'],
        },
        stopLoss: {
            kind: 'number',
            default: 3,
            min: 0,
            step: 0.5,
            label: 'Stop loss, in usual ranges (0 for none)',
        },
    },
    settings: { commission: { perOrder: 1 }, slippage: 1 },
    start({ inputs, orders }) {
        const fast = ema(inputs.fast)
        const slow = ema(inputs.slow)
        const range = atr(14)
        const crossed = cross()

        return bar => {
            const usual = range.next(bar)
            const went = crossed.next(
                fast.next(bar.close),
                slow.next(bar.close),
            )
            const exit =
                inputs.stopLoss > 0
                    ? { stopLoss: { points: inputs.stopLoss * usual } }
                    : {}
            if (went === 'up') {
                orders.enter('long', exit)
            } else if (went === 'down') {
                if (inputs.sides === 'long only') {
                    orders.close()
                } else {
                    orders.enter('short', exit)
                }
            }
        }
    },
})
