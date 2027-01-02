// Everything behind the page of somebody who is signed in: the test, and the chart that shows its trades. It knows nothing of React.

import { indicators } from 'virtual:traderspost-library'
import {
    type Account,
    AccountBook,
    type Instrument,
    type LiveStream,
    openAccounts,
} from '@traderspost/accounts'
import {
    addIndicators,
    type Chosen,
    followLink,
    readLink,
    TIMEFRAMES,
    TradingChart,
    writeLink,
} from '@traderspost/chart'
import { Workers } from '@traderspost/engine'
import { Backtest, type BarStore, feedFor, Study } from '@traderspost/runner'
import type { AnalyticsTrade, Scope } from '@traderspost/sdk'
import { strategyOf } from '../strategies/index.ts'
import { forgetBars, keptBarsOf } from './kept-bars.ts'
import { theme } from './theme.ts'
import { symbols, traderspost } from './traderspost/client.ts'

const DAY = 86_400_000
/** How many days are tried at first. */
const FIRST_DAYS = 180
/** How many bars are shown before and after a trade. */
const AROUND = 30

/** What is tried when the account has nothing with bars of the past. */
const FIRST_TICKER: Instrument = {
    symbol: 'AAPL',
    assetClass: 'us_equity',
    about: 'Apple Inc.',
}

/** The futures of some brokers have only live prices. */
function hasBars({ ticker, account }: Chosen): boolean {
    try {
        feedFor(ticker, account)

        return true
    } catch {
        return false
    }
}

const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10)
/** The chart has names of its own for the timeframes. */
const chartName = (timeframe: string) =>
    Object.keys(TIMEFRAMES).find(name => TIMEFRAMES[name] === timeframe) ?? '60'

/** For a search, which then uses several cores. They start with the first one. */
const workers = new Workers(
    () =>
        new Worker(new URL('./tester.worker.ts', import.meta.url), {
            type: 'module',
        }),
)

// Before the chart is made, so that one that was on it comes back with it.
addIndicators(indicators)

/** Reads the accounts and what was tried last. */
export async function openTester(scopes: Scope[]): Promise<Tester> {
    const { stream, accounts } = await openAccounts(traderspost, scopes)

    const store = keptBarsOf(accounts)
    if (store === null) {
        await forgetBars()
    }
    const strategy = new URLSearchParams(location.search).get('strategy')
    const asked = { accounts, symbols, timeframe: '60' }
    const tester = new Tester(
        stream,
        accounts,
        await readLink(asked),
        store,
        strategyOf(strategy),
    )
    followLink(asked, chosen => tester.follow(chosen))

    return tester
}

export class Tester {
    readonly accounts: [Account, ...Account[]]
    readonly test: Backtest
    /** Looks for better inputs of the test. */
    readonly study: Study
    readonly chart: TradingChart
    /** The end of the time that is on the chart. */
    #shown = ''

    constructor(
        stream: LiveStream,
        accounts: [Account, ...Account[]],
        chosen: Chosen,
        store: BarStore | null,
        strategy = strategyOf(null),
    ) {
        const ticker = hasBars(chosen) ? chosen.ticker : FIRST_TICKER
        this.accounts = accounts
        this.chart = new TradingChart({
            client: traderspost,
            stream,
            book: new AccountBook(traderspost, stream),
            ...chosen,
            ticker,
        })
        this.test = new Backtest(
            traderspost,
            {
                strategy,
                ticker,
                account: chosen.account,
                timeframe: TIMEFRAMES[chosen.timeframe] ?? '1h',
                session: 'regular',
                from: dayOf(Date.now() - FIRST_DAYS * DAY),
                to: dayOf(Date.now()),
                inputs: {},
                settings: {},
            },
            { workers, store },
        )
        this.study = new Study(this.test)
        this.chart.setLight(theme.isLight)
        theme.onChange(() => this.chart.setLight(theme.isLight))
        // Never the trades of the account, which could be taken for those of the test.
        this.chart.overlay.showTested([])
        this.test.onChange(() => this.#follow())
        this.#follow()
    }

    /** Shows one trade of the test on the chart. */
    show({ entryAt, exitAt }: AnalyticsTrade): void {
        if (entryAt !== null) {
            const around = AROUND * this.#barLength
            this.chart.lookAt({
                from: entryAt.getTime() - around,
                to: (exitAt ?? entryAt).getTime() + around,
            })
        }
    }

    /** The address of the page says something else now. */
    follow(chosen: Chosen): void {
        const { ticker, account, timeframe } = chosen
        if (hasBars(chosen)) {
            this.test.change({
                ticker,
                account,
                timeframe: TIMEFRAMES[timeframe] ?? '1h',
            })
        }
    }

    /** The chart shows what is tried. */
    #follow(): void {
        const { plan, result, state } = this.test
        const { market, overlay } = this.chart
        const timeframe = chartName(plan.timeframe)
        if (
            market.ticker !== plan.ticker ||
            market.timeframe !== timeframe ||
            market.account !== plan.account
        ) {
            overlay.showTested([])
            this.chart.choose({
                ticker: plan.ticker,
                timeframe,
                ...(plan.account !== null && { account: plan.account }),
            })
            this.#shown = ''
        }
        writeLink(market)
        // The same one is tried after a reload, as when its file was changed.
        const address = new URL(location.href)
        address.searchParams.set('strategy', plan.strategy.name)
        history.replaceState(null, '', address)
        if (state !== 'ready' || result === null) {
            return
        }
        // The chart has one symbol, and a test can have more.
        overlay.showTested(
            [...result.trades, ...result.open].filter(
                ({ symbol = plan.ticker.symbol }) =>
                    symbol === plan.ticker.symbol,
            ),
        )
        if (this.#shown !== plan.to) {
            this.#shown = plan.to
            // The newest bars are there anyway.
            if (result.to < Date.now() - 7 * DAY) {
                this.chart.lookAt({
                    from: result.to - 4 * AROUND * this.#barLength,
                    to: result.to,
                })
            }
        }
    }

    /** How long a bar takes with the nights between them, or 0 before there are any. */
    get #barLength(): number {
        const { result } = this.test

        return result === null || result.bars === 0
            ? 0
            : (result.to - result.from) / result.bars
    }
}
