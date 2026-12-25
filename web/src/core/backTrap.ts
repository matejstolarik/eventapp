import { useEffect, useRef } from 'react'

// Task 105: system Back for the login screens, panels and confirmations. Each open
// layer has one history entry; only the top layer gets Back.

interface Trap { onBack: () => boolean }
const stack: Trap[] = []
const releasing: (() => void)[] = []
let installed = false

function pushEntry(): void { history.pushState({ trap: true }, '', window.location.href) }

function onPop(): void {
  const done = releasing.shift()
  if (done) { done(); return }
  const top = stack.pop()
  if (!top) return
  if (top.onBack()) { stack.push(top); pushEntry() }
}

/** onBack: return true to stay open (one step back inside), false when the layer closes. */
export function openTrap(onBack: () => boolean): { release: () => Promise<void> } {
  if (!installed) { installed = true; window.addEventListener('popstate', onPop) }
  const trap: Trap = { onBack }
  stack.push(trap)
  pushEntry()
  return {
    /** Removes the history entry; wait for it before opening another layer or navigating. */
    release() {
      const i = stack.lastIndexOf(trap)
      if (i < 0) return Promise.resolve()
      stack.splice(i, 1)
      return new Promise<void>(resolve => {
        const done = () => { clearTimeout(t); resolve() }
        const t = setTimeout(() => {
          const k = releasing.indexOf(done)
          if (k >= 0) releasing.splice(k, 1)
          resolve()
        }, 500)
        releasing.push(done)
        history.back()
      })
    },
  }
}

/** One trap per mounted layer. The layer must call the returned release before it closes itself. */
export function useBackTrap(onBack: () => boolean): () => Promise<void> {
  const cb = useRef(onBack)
  cb.current = onBack
  const ref = useRef<ReturnType<typeof openTrap> | null>(null)
  // Opened once: StrictMode runs the effect twice, so there is no cleanup
  useEffect(() => { ref.current ??= openTrap(() => cb.current()) }, [])
  return () => ref.current?.release() ?? Promise.resolve()
}
