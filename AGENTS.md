# Rules for working on this app

For AI coding tools and for people. It shows what a strategy would have made, and people take that for more than it is. Read "Never break these" first.

## What it is

A page that runs a trading strategy on past market data and shows the result, a chart with every trade, a curve, a calendar and all the numbers. TypeScript,
React and Vite, with no server of its own. It is made with the [TradersPost App Kit](https://github.com/TradersPost/traderspost-app-kit):

| Package                 | What it does here                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `@traderspost/engine`   | Runs a strategy bar by bar and fills its orders. Its README says how, and lists the indicators |
| `@traderspost/runner`   | `Backtest` reads the bars and runs the test at each change. `Study` looks for better inputs    |
| `@traderspost/chart`    | The chart, and the trades of the test on it                                                    |
| `@traderspost/react`    | The components. From `/backtest` those for the test, from `/analytics` those for what came out |
| `@traderspost/ui`       | The general components, those of shadcn/ui, and the colors                                     |
| `@traderspost/accounts` | The accounts, the search for symbols, and the live prices of the chart                         |
| `@traderspost/sign-in`  | The sign-in to TradersPost, its tokens and their renewal                                       |
| `@traderspost/mock`     | The pretend API of `npm run demo` and the tests                                                |
| `@traderspost/vite`     | The security policy, the license texts and the port of the build                               |

A change of one of these is made in that repository, not in `node_modules`. How something looks is here.

## Commands

| Command            | What it does                                                                          |
| ------------------ | ------------------------------------------------------------------------------------- |
| `npm run demo`     | Runs it with invented accounts, at http://127.0.0.1:8908. **Use this while you work** |
| `npm run dev`      | Runs it against TradersPost, with the accounts of whoever signs in                    |
| `npm run check`    | Lint, types, unit tests and build. Has to pass before a change is done                |
| `npm run test:e2e` | The built app in a browser, against the mock                                          |
| `npm run format`   | Formats the code                                                                      |

The demo has a scenario for what can go wrong, such as `broker-down`, `market-closed` and `new-person`. Start in one with
`MOCK_SCENARIO=crash npm run demo`, or go to another while it runs:

```bash
curl http://127.0.0.1:8909/mock/scenarios
curl -X PUT http://127.0.0.1:8909/mock/scenario -d '{"name":"crash"}'
```

The prices of the mock are made up, and so is every result with them. Do not tune a strategy on them.

## Write a strategy

A file in `strategies/`, and a line in `strategies/index.ts`. Its fields come by themselves. Start with a copy of `averages.ts`.

Or a file in `library/strategies/`, which needs no line: `virtual:traderspost-library` has all of them, and those of the folder that `TRADERSPOST_LIBRARY` names in the environment.
An indicator of your own goes into `library/indicators/` with `defineIndicator` of `@traderspost/engine`. It is then in the list of the chart, and a strategy can use it too:
`import pullback from '../indicators/pullback.ts'`, `const next = pullback.start({ length: 21 })` in `start`, and `next(bar).distance` once for each bar.

1. Make the indicators in `start`, and give each its next value **at every bar**, not only when you need it.
2. Return what happens when a bar has closed. An order given there fills at the next open: there is no way to trade at a price that is already over.
3. `desk.position`, `desk.equity` and `desk.index` change with every bar. Read them from `desk` each time.
4. Everything a person may want to change is an input, with a default and its limits.
5. No clock, no `Math.random()`, no network, and nothing kept outside of `start`: the same bars have to give the same trades.
6. `export default` the strategy, so that `npx traderspost-run` can run the file on live bars. **Never add `--send-to` or `--allow-live` yourself:** they trade.
7. Add a test to `test/strategies.test.ts` with prices that make it get in and out.

Do not call a strategy good because it made much here, or because its inputs were the best of many. Walk forward first. Say how many trades it took, how deep it fell, and try other years and symbols.

## Never break these

1. **The app only reads.** It asks for no permission to trade.
2. **It always says that it is simulated.** `TestNotes` stays where the result is.
3. **A result is for the person who ran it.** No public page of results, no ranking, and no promise of what a strategy will make.
4. **No numbers of a test that failed.** Nor those of the one before in their place.
5. **The trades on the chart are those of the test,** never mixed with those of the account.
6. **A refresh token is used once.** `@traderspost/sign-in` takes care of it. Do not read or store the tokens yourself.
7. **No secret in the code or in `.env`.** `VITE_` variables end up in the page. The app needs no client secret.
8. **No script from another site,** and no wider `Content-Security-Policy` than needed: any script in the page can read the tokens.
9. **Kept bars are for one person.** Each sign-out goes through `signIn.end()`, which deletes them.
10. **No market data from elsewhere** without its owner's permission. Some sites forbid to use theirs in another program.

## Where things are

| Where                  | What is in it                                                  |
| ---------------------- | -------------------------------------------------------------- |
| `strategies/`          | The strategies. They know nothing of the page                  |
| `src/tester.ts`        | The test and the chart, and how the chart follows the test     |
| `src/tester.worker.ts` | What runs on the other cores for a search: the same strategies |
| `src/kept-bars.ts`     | Whose bars stay in the browser, and how they are deleted       |
| `src/page/`            | The page: which parts are on it, and where                     |
| `src/traderspost/`     | The sign-in and the client of the API                          |
| `src/welcome/`         | The words of the sign-in page                                  |
| `src/theme.ts`         | Dark or light, made before anything is drawn                   |
| `src/main.tsx`         | Shows the sign-in or the page                                  |
| `mock/`                | Runs the app on invented accounts. Not part of the build       |
| `test/`, `e2e/`        | Unit tests (Vitest) and browser tests (Playwright)             |

## How the code is written

- A `.ts` file knows nothing of React. What changes over time is a `Store` (of `@traderspost/accounts`), and a `.tsx` file draws it with `useStore`.
- The styles of a component are in the `.module.css` beside it. `src/styles.css` has the colors.
- Types are strict. No `any`, no `!`: check, or throw with a message that says what is wrong.
- Do not write rules for one broker: the app has to work with each one TradersPost supports, and with the next.
- A broker is shown with `BrokerLogo` and its name beside it. Its logo comes from TradersPost and is a trademark of its owner: do not change its colors
  or shape, and never say that a broker is a partner.
- Profit is green and loss is red, always with its sign too. The deeper the color of a day, the larger the amount.
- What waits for the API is as large before the answer as after it, with `Pending`, so that nothing on the screen moves.
- What the app remembers goes through `readStored`, `writeStored` and `onStored` of `@traderspost/accounts`, never straight to `localStorage`: then one
  `setStorage` keeps all of it on a server. Look at what comes back before you use it, as it can be of an older version.
- A button, a field, a card or a tab is a component of `@traderspost/react` or, when that has none, of `@traderspost/ui`, which is shadcn/ui. A plain element has no look.
- Colors are the variables of `@traderspost/ui` (`--foreground`, `--card`, `--border` and so on), so that the light theme works too.
- A change of behavior comes with a test.

## Where to look things up

- The API: https://docs.traderspost.io
- The App Kit: the `README.md` and `src/` of each package in `node_modules/@traderspost/`
- The SDK: `node_modules/@traderspost/sdk/README.md` and its types
