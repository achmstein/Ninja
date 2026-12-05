import { create } from 'zustand'

type SignInPromptState = {
  /** Why it asks, or null while it is closed */
  reason: string | null
  ask: (reason: string) => void
  close: () => void
}

/**
 * One sign-in, opened from anywhere that needs an account first (calling the
 * waiter, say): nothing at a table is done without one. The host is mounted
 * once at the root.
 */
export const usePrompt = create<SignInPromptState>((set) => ({
  reason: null,
  ask: (reason) => set({ reason }),
  close: () => set({ reason: null }),
}))

/** Opens the sign-in, saying why */
export function askToSignIn(reason: string) {
  usePrompt.getState().ask(reason)
}
