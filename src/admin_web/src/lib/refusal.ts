/**
 * Why the server refused, when it said so in words: a plain sentence, or a
 * problem's detail. Null for anything else (a network failure, a stack
 * trace), so the caller shows its own message.
 */
export function refusalOf(error: unknown): string | null {
  const data = (error as { response?: { data?: unknown } } | null)?.response?.data
  const said = typeof data === 'string' ? data : (data as { detail?: unknown } | null | undefined)?.detail
  return typeof said === 'string' && said.length > 0 && said.length < 300 ? said : null
}
