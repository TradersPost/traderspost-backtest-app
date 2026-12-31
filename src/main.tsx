// Asks to sign in, or shows the page.

import { startApp } from '@traderspost/react'
import { Brand } from './page/Brand.tsx'
// The theme is there before anything is drawn.
import './theme.ts'
import { signIn } from './traderspost/sign-in.ts'
import { SignIn } from './welcome/SignIn.tsx'

await startApp({
    signIn,
    logo: <Brand />,
    welcome: reason => <SignIn reason={reason} />,
    open: async ({ show }) => {
        // The chart is most of the app, and the sign-in does without it.
        const [{ openTester }, { BacktestPage }] = await Promise.all([
            import('./tester.ts'),
            import('./page/BacktestPage.tsx'),
        ])
        const tester = await openTester(signIn.scopes)
        show(<BacktestPage tester={tester} />)
    },
})
