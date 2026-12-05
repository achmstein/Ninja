import { usePrompt } from '../sign-in-prompt'
import { SignInSheet } from './sign-in-options'

/** The one sign-in anything needing an account opens (askToSignIn), mounted once at the root */
export function SignInPromptHost() {
  const reason = usePrompt((s) => s.reason)
  const close = usePrompt((s) => s.close)
  return <SignInSheet open={reason != null} onOpenChange={(open) => !open && close()} title={reason ?? undefined} />
}
