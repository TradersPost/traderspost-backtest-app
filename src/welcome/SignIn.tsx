import { type NotSignedIn, SignInPage } from '@traderspost/react'
import { goToSignIn } from '../traderspost/sign-in.ts'

export const SignIn = ({ reason }: { reason: NotSignedIn | null }) => (
    <SignInPage
        title={<>Try your idea on the&nbsp;past.</>}
        lead="Write a strategy, run it on real market data, and see every trade it would have made."
        help="This app can only look. It cannot place, change or cancel an order, and never sees your password."
        footer="An official TradersPost app, built with the App Kit."
        reason={reason}
        onSignIn={goToSignIn}
    />
)
