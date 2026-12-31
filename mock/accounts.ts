// Who the app is tried with: somebody with accounts at several brokers. All of it is invented.
import type { MockAccount } from '@traderspost/mock'

export const ACCOUNTS: MockAccount[] = [
    { broker: 'alpaca', mode: 'live', name: 'Swing trades' },
    { broker: 'ts', mode: 'paper', name: 'Practice' },
    { broker: 'coinbase', mode: 'live', name: 'Coins' },
]
