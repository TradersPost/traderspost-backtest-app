// The bars that stay in this browser for the next time. They are for the person who read them, and for nobody else.
import type { Account } from '@traderspost/accounts'
import { PageBars } from '@traderspost/runner'

/**
 * Where the bars of whoever is signed in stay. Those of another person are deleted when it is read first. Null for somebody without an account at a
 * broker: nothing tells that person from the next one, so nothing is kept.
 */
export function keptBarsOf(accounts: readonly Account[]): PageBars | null {
    // The API has no id of the person, but nobody else has an account with this one. The first of them in order, as the page can list them in another one.
    const [owner] = accounts
        .flatMap(({ id }) => (id === undefined ? [] : [id]))
        .sort()

    return owner === undefined ? null : new PageBars(owner)
}

/** Deletes them, whoever they are of. */
export async function forgetBars(): Promise<void> {
    try {
        await new PageBars('nobody').clear()
    } catch (error) {
        // A browser can refuse to keep anything, and then there is nothing to delete.
        console.warn('The kept bars were not deleted.', error)
    }
}
