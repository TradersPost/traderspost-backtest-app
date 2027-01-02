import { LOOK_SCOPES, SignIn } from '@traderspost/sign-in'
import { API } from '../config.ts'
import { forgetBars } from '../kept-bars.ts'

class AppSignIn extends SignIn {
    /** Signs out, and leaves no market data behind. */
    override async end(): Promise<void> {
        await forgetBars()
        await super.end()
    }
}

/** The sign-in of this tab. People see the name when they allow the app. */
export const signIn = new AppSignIn({
    appName: 'TradersPost Backtest',
    api: API,
    // When it is opened to sign in at once.
    scopes: LOOK_SCOPES,
})

/** Goes to TradersPost. This app only looks: it asks for nothing that could send an order. */
export const goToSignIn = (): Promise<void> => signIn.start(LOOK_SCOPES)
