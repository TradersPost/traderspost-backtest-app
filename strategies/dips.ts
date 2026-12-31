import { defineStrategy } from '@traderspost/engine'
import { rsi, sma } from '@traderspost/engine/indicators'

export const dips = defineStrategy({
    name: 'Dips',
    description:
        'Buys a fall while the price is above its long average, and sells the way back up.',
    inputs: {
        length: { kind: 'number', default: 3, min: 1, label: 'RSI length' },
        below: {
            kind: 'number',
            default: 20,
            min: 1,
            max: 99,
            label: 'Buy when the RSI is below',
        },
        above: {
            kind: 'number',
            default: 70,
            min: 1,
            max: 99,
            label: 'Sell when it is above',
        },
        trend: {
            kind: 'number',
            default: 100,
            min: 1,
            label: 'Bars of the long average',
        },
    },
    settings: { commission: { perOrder: 1 }, slippage: 1 },
    start(desk) {
        const { inputs, orders } = desk
        const strength = rsi(inputs.length)
        const average = sma(inputs.trend)

        return ({ close }) => {
            const now = strength.next(close)
            const isRising = close > average.next(close)
            if (desk.position.side === null) {
                if (isRising && now < inputs.below) {
                    orders.enter('long')
                }
            } else if (now > inputs.above) {
                orders.close()
            }
        }
    },
})
