// What runs on the other cores for a search: the same strategies as on the page, as a worker cannot be given one.
import { work } from '@traderspost/engine'

// Those of the library take a moment to load. What the page asks meanwhile would be lost, and the search would never end.
const early: unknown[] = []
const keep = ({ data }: MessageEvent) => early.push(data)
addEventListener('message', keep)
const { STRATEGIES } = await import('../strategies/index.ts')
removeEventListener('message', keep)
work(STRATEGIES)
for (const data of early) {
    dispatchEvent(new MessageEvent('message', { data }))
}
