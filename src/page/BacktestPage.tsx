import { CLASS_NAMES } from '@traderspost/accounts/text'
import type { InputValue, Result } from '@traderspost/engine'
import {
    AccountMenu,
    Button,
    SettingsButton,
    SymbolPicker,
    useStore,
} from '@traderspost/react'
import {
    BreakdownBars,
    HourBars,
    PnlCalendar,
    ResultDialog,
    ResultsTable,
    ResultTotals,
} from '@traderspost/react/analytics'
import {
    LuckChart,
    MeasureTables,
    MonthTable,
    OtherSymbols,
    PerformanceChart,
    RuleFields,
    StrategyFields,
    StudyPanel,
    TestFields,
    TestNotes,
    TestProgress,
} from '@traderspost/react/backtest'
import { ChartStage } from '@traderspost/react/chart'
import type { Backtest } from '@traderspost/runner'
import { tradesCsv } from '@traderspost/runner/text'
import type { AnalyticsTrade } from '@traderspost/sdk'
import { useRef, useState } from 'react'
import { STRATEGIES } from '../../strategies/index.ts'
import type { Tester } from '../tester.ts'
import { theme } from '../theme.ts'
import { symbols } from '../traderspost/client.ts'
import { signIn } from '../traderspost/sign-in.ts'
import styles from './BacktestPage.module.css'
import { Brand } from './Brand.tsx'

/** A strategy and what it would have made. Each change on the left runs the test again. */
export function BacktestPage({ tester }: { tester: Tester }) {
    const { test, study, chart, accounts } = tester
    useStore(test)
    const { results, result, state, plan } = test
    const [trade, setTrade] = useState<AnalyticsTrade | null>(null)
    const place = useRef<HTMLElement>(null)
    const showTrade = (one: AnalyticsTrade) => {
        setTrade(null)
        tester.show(one)
        place.current?.scrollIntoView({ block: 'start' })
    }

    return (
        <>
            <Header test={test} accounts={accounts} />
            <div className={styles.page}>
                <aside className={styles.side}>
                    <StrategyFields test={test} strategies={STRATEGIES} />
                    <TestFields test={test} />
                    <details className={styles.more}>
                        <summary>Rules and costs</summary>
                        <RuleFields test={test} />
                    </details>
                    <section>
                        <h2>More symbols</h2>
                        <OtherSymbols
                            test={test}
                            account={plan.account ?? accounts[0]}
                            find={(typed, one) => symbols.find(typed, one)}
                        />
                    </section>
                </aside>
                <main className={styles.main}>
                    <div className={styles.top}>
                        <TestProgress test={test} />
                        {/* The numbers of the test before would be taken for those of the one that failed. */}
                        {state !== 'failed' && (
                            <>
                                <ResultTotals results={results} />
                                <TestNotes test={test} />
                            </>
                        )}
                    </div>
                    <section
                        ref={place}
                        aria-label="Chart"
                        className={styles.chart}
                    >
                        <ChartStage chart={chart} />
                    </section>
                    {state !== 'failed' && (
                        <>
                            <PerformanceChart test={test} />
                            <section>
                                <h2>Months</h2>
                                <MonthTable test={test} />
                            </section>
                            <div className={styles.pair}>
                                <PnlCalendar results={results} />
                                <section>
                                    <h2>Time of day</h2>
                                    <HourBars results={results} />
                                </section>
                            </div>
                            <section>
                                <h2>All the numbers</h2>
                                <MeasureTables test={test} />
                            </section>
                            {(plan.others ?? []).length > 0 && (
                                <section>
                                    <h2>Symbols</h2>
                                    <BreakdownBars results={results} />
                                </section>
                            )}
                            <section>
                                <h2>Better inputs</h2>
                                <StudyPanel study={study} allows={fits} />
                            </section>
                            <section>
                                <h2>How much of it was luck</h2>
                                <LuckChart test={test} />
                            </section>
                            <section>
                                <div className={styles.head}>
                                    <h2>Trades</h2>
                                    {result !== null && (
                                        <Button
                                            size="small"
                                            onClick={() => saveTrades(result)}
                                        >
                                            Save as CSV
                                        </Button>
                                    )}
                                </div>
                                <ResultsTable
                                    results={results}
                                    onOpen={setTrade}
                                />
                            </section>
                        </>
                    )}
                </main>
            </div>
            {trade !== null && (
                <ResultDialog trade={trade} onClose={() => setTrade(null)}>
                    <Button look="main" onClick={() => showTrade(trade)}>
                        Show on the chart
                    </Button>
                </ResultDialog>
            )}
        </>
    )
}

/** A fast average that is slower than the slow one is no strategy. */
const fits = ({ fast, slow }: Record<string, InputValue>): boolean =>
    fast === undefined || slow === undefined || Number(fast) < Number(slow)

function saveTrades(result: Result): void {
    const url = URL.createObjectURL(
        new Blob([tradesCsv(result)], { type: 'text/csv' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = `${result.strategy} ${result.instrument.symbol}.csv`
    link.click()
    URL.revokeObjectURL(url)
}

/** What it is tried on. */
function Header({
    test,
    accounts,
}: {
    test: Backtest
    accounts: Tester['accounts']
}) {
    useStore(test)
    const { ticker, account } = test.plan
    const chosen = account ?? accounts[0]

    return (
        <header className={styles.header}>
            <Brand />
            <SymbolPicker
                account={chosen}
                symbol={ticker.symbol}
                find={(typed, one) => symbols.find(typed, one)}
                onPick={picked => test.change({ ticker: picked })}
            />
            <div className={styles.name}>
                {[ticker.about, CLASS_NAMES[ticker.assetClass]]
                    .filter(Boolean)
                    .join(' · ')}
            </div>
            <div className={styles.whose}>
                {chosen.id !== undefined && (
                    <AccountMenu
                        name="Bars of"
                        accounts={accounts}
                        chosen={chosen}
                        onChoose={one => test.change({ account: one })}
                    />
                )}
                <SettingsButton theme={theme} />
                <Button look="link" onClick={() => signIn.end()}>
                    Sign out
                </Button>
            </div>
        </header>
    )
}
