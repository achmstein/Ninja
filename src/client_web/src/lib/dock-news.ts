import { create } from 'zustand'

/** How long a piece of news holds the dock's row */
export const NEWS_MS = 3500

/**
 * News for the dock: for a moment the row says what just happened ("Your order is confirmed", "You
 * earned 25 points") and the dock glows, then the row comes back. Anything may say something; the
 * last thing said wins, each with its own id so the same words twice glow twice.
 */
export const useDockNews = create<{
  news: { id: number; text: string } | null
  say: (text: string) => void
  clear: (id: number) => void
}>((set) => ({
  news: null,
  say: (text) => {
    const id = Date.now() + Math.random()
    set({ news: { id, text } })
    window.setTimeout(() => useDockNews.getState().clear(id), NEWS_MS)
  },
  clear: (id) => set((s) => (s.news?.id === id ? { news: null } : s)),
}))
