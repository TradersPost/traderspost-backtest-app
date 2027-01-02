# TradersPost Backtest

**Try a trading idea on past market data, and see every trade it would have made.** Write a strategy in TypeScript, run it on stocks, crypto, forex or futures, and
change it until you know how it behaves. Built with React and the [TradersPost App Kit](https://github.com/TradersPost/traderspost-app-kit).

**An official TradersPost app, made to be changed by you and your AI coding agent:** take it as the start of [your own app](#build-your-own-app-from-it).

![A strategy with two averages: its settings, what it would have made, and each trade on the chart. All prices are invented](docs/screenshot.png)

> **Not trading advice.** A test is a simulation: real fills, costs and future prices are different. The app can only look: it asks for no permission to place, change or cancel an order.

## Build your own app from it

**This repository is a starting point for you and an AI coding agent,** such as [Claude Code](https://claude.com/claude-code), [Codex](https://openai.com/codex) or [Cursor](https://cursor.com). You say what
your strategy should do, and the agent writes it. The parts that are hard to get right are here already: the sign-in, the market data, and an engine that fills orders without looking ahead.

1. **Get the code** and run it with invented prices, as [below](#try-it-in-a-minute).
2. **Open the folder in your agent** and tell it what you want to try:

    ```text
    Read README.md and AGENTS.md first. I want to try a strategy of my own:
    buy when the price goes above the high of the first 30 minutes of the day, with a stop at
    the low of these 30 minutes, and get out at the end of the day.

    Ask me what you need to know, and show me a short plan before you change anything.
    When it works, run `npm run check` and `npm run test:e2e`, and show me how it looks.
    ```

3. **Look at it, and ask for the next change.** There are more ideas under [Make it yours](#make-it-yours).

[AGENTS.md](AGENTS.md) is written for the agent: how to write a strategy, how to test a change, and what must never break. Most agents read it by themselves.

## Try it in a minute

You need [Node](https://nodejs.org) 24 or newer, and no account:

```bash
git clone https://github.com/TradersPost/traderspost-backtest-app.git
cd traderspost-backtest-app
npm ci
npm run demo
```

Open http://127.0.0.1:8908 and choose "Sign in to TradersPost", then "Allow". The accounts and prices are invented, so what a strategy makes on them means nothing.

Then try this:

1. Change a number of the strategy: the test runs again at once.
2. Choose another strategy, and another symbol above.
3. Set the commission and the slippage to zero, and see how much of the result was only that.
4. Open a trade in the table and choose "Show on the chart".
5. Choose bars of 5 minutes in place of an hour.
6. Under "Better inputs", try all of them, and then "Walk forward" to see whether they hold on days they were not found with.
7. Open "Rules and costs" and end the test at a drawdown of 5%.
8. Add a second symbol: both trade with the same money.

![The strategy against buying and holding, how far it was below its highest, and what each month made](docs/performance.png)

It works on a phone too:

<img src="docs/phone.png" width="250" alt="The same page on a phone, with the parts below each other">

## A strategy

This is a whole one. It goes in [`strategies/`](strategies), with a line in [`strategies/index.ts`](strategies/index.ts), and the page makes the fields for its inputs:

```ts
import { defineStrategy } from '@traderspost/engine'
import { cross, ema } from '@traderspost/engine/indicators'

export default defineStrategy({
    name: 'Simple',
    inputs: {
        fast: { kind: 'number', default: 9, min: 1 },
        slow: { kind: 'number', default: 21, min: 1 },
    },
    start({ inputs, orders }) {
        const fast = ema(inputs.fast)
        const slow = ema(inputs.slow)
        const crossed = cross()

        // Called when a bar has closed. An order fills at the next open.
        return ({ close }) => {
            const went = crossed.next(fast.next(close), slow.next(close))
            if (went === 'up') {
                orders.enter('long', { stopLoss: { percent: 2 } })
            } else if (went === 'down') {
                orders.close()
            }
        }
    },
})
```

It knows nothing of the page, so the same file runs in Node too. What a strategy can do, and how its orders fill, is in the README of
[`@traderspost/engine`](https://github.com/TradersPost/traderspost-app-kit/tree/main/packages/engine).

## Run it on live bars

The same file runs forward, as the prices come. This works on any computer with Node that stays on, such as a server:

```bash
export TRADERSPOST_TOKEN=…
npx traderspost-run strategies/averages.ts --symbol AAPL --timeframe 5m --input fast=9
```

It only simulates and says what it would have done. With `--send-to` it sends each trade as a signal to one of your strategies at TradersPost, which decides what
is really traded. It refuses one that trades with real money unless you allow that. Read
[what to know first](https://github.com/TradersPost/traderspost-app-kit/tree/main/packages/runner#on-live-bars): a stop, for example, is only watched while the program runs.

## Use it with your TradersPost account

```bash
npm run dev
```

Open http://127.0.0.1:8908 and sign in on TradersPost. There is no key to create and nothing to configure: the app registers itself and never sees
your password. It asks for these permissions, and none of them can trade:

| Permission       | For                                               |
| ---------------- | ------------------------------------------------- |
| `read:account`   | The brokers TradersPost supports                  |
| `read:trading`   | The list of your broker accounts, and market data |
| `stream:market`  | The live price on the chart                       |
| `stream:trading` | The account the chart belongs to                  |

**The public API is not open to everyone yet.** Until it is, use `npm run demo`. The [documentation](https://docs.traderspost.io) has the news.

## Good to know

- **An order fills at the open of the next bar,** never at a price the strategy has already seen. Within a bar nobody knows which price came first, and the engine
  takes the way from the open to the nearer end of the bar first.
- **Stocks, crypto and forex have the market data of TradersPost.** That of futures comes from your broker: choose an account whose broker shares it.
- **Splits are worked into the prices of stocks, dividends are not.**
- **A good result in the past is easy to find.** Change the numbers often enough and one of them fits. Try it on another year and another symbol before you believe it.
- **A test reads up to 3,000,000 bars,** more than 20 years of one-minute bars of a stock, and up to 100,000 of a broker. They stay in this browser for the next time, for the person
  who read them only: signing out deletes them, and so does the sign-in of another person.
- **A search uses several cores,** half of them and not more than eight.
- **The App Kit is not on npm yet.** Its packages are installed from its GitHub release, which `.npmrc` allows.
- **There is no server.** The tokens are in the `sessionStorage` of the open tab and gone when it closes. [SECURITY.md](SECURITY.md) has more.

## Keep it on your server

The app remembers the theme and the last symbol in the browser. To have that on every device of a person, keep it on your server. It is one call,
as the first thing in `open` of [`main.tsx`](src/main.tsx), when the person is signed in and before the page is drawn:

```ts
import { openServerStorage, setStorage } from '@traderspost/accounts'

setStorage(
    await openServerStorage({
        // Everything of this person: { 'traderspost-theme': 'light', ... }
        load: () => fetch('/api/kept').then(answer => answer.json()),
        save: async (key, value) => {
            const answer = await fetch(`/api/kept/${encodeURIComponent(key)}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(value),
                keepalive: true,
            })
            if (!answer.ok) {
                throw new Error(`Not saved: ${answer.status}`)
            }
        },
    }),
)
```

Nothing else in the app changes: the parts of the App Kit keep theirs there, and what you add with `readStored` and `writeStored` goes there too. Your server needs a sign-in of its own and one
table with the person, the key and the value. More is in the
[App Kit](https://github.com/TradersPost/traderspost-app-kit/tree/main/packages/accounts#keep-it-on-your-server). The tokens of TradersPost stay in the tab.

## Make it yours

Some ideas to ask your agent for:

- "Keep each test I run, with a note, so that I can compare two of them."
- "Let the strategy hold only the three strongest of ten symbols."
- "Show what the ten best inputs would have made in one chart."

To put it online, run `npm run build` and serve `dist/` over `https` at the root of a domain. Give it your own logo and name: the TradersPost logo
and those of the brokers are trademarks of their owners, and only show what TradersPost connects to.

| Command            | What it does                                                                       |
| ------------------ | ---------------------------------------------------------------------------------- |
| `npm run demo`     | Runs the app with invented accounts                                                |
| `npm run dev`      | Runs it with your TradersPost account                                              |
| `npm run check`    | Lint, types, unit tests and build                                                  |
| `npm run test:e2e` | The browser tests. The first time, run `npx playwright install chromium` before it |

For how you really traded, see the [Analytics app](https://github.com/TradersPost/traderspost-analytics-app).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), and [SECURITY.md](SECURITY.md) for security problems.

## License

[Apache 2.0](LICENSE). The font is [Inter](https://rsms.me/inter/): see [NOTICE](NOTICE).
