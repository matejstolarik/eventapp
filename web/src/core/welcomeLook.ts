// Task 108 (docs/design.md 7d.14): the welcome screen is pink, the rest of the app dark.
// The class also paints <body>, so nothing dark shows between the pink start-up
// screen (099) and the welcome screen. The script in index.html sets the same two
// things before the first paint; keep them in step.
export const WELCOME_CLASS = 'welcome-pink'
const PINK = '#FF4D8D'
const DARK = '#111118'

export function setWelcomeLook(on: boolean): void {
  document.documentElement.classList.toggle(WELCOME_CLASS, on)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? PINK : DARK)
}
