import { DemoApiError } from './error'

/**
 * Switches for reviewing UI states, set with `?demo=<mode>` on any page and kept
 * for the browser tab until `?demo=off`.
 */
const DEMO_MODES = ['slow', 'error', 'offline'] as const
type DemoMode = (typeof DEMO_MODES)[number]

const MODE_KEY = 'mro_demo_mode_v1'
const LATENCY_MS = 250
export const SLOW_LATENCY_MS = 3000

let memoryMode: string | null = null

export function getDemoMode(): DemoMode | null {
  const requested = new URLSearchParams(window.location.search).get('demo')
  if (requested !== null) memoryMode = requested
  try {
    if (requested !== null) window.sessionStorage.setItem(MODE_KEY, requested)
    memoryMode = window.sessionStorage.getItem(MODE_KEY)
  } catch {
    // Blocked storage: the mode lasts until reload.
  }
  return DEMO_MODES.find((mode) => mode === memoryMode) ?? null
}

/** Waits like a real request, then fails it when the current mode asks for that. */
export async function simulateNetwork({
  signal,
  canFail = true,
}: { signal?: AbortSignal | null; canFail?: boolean } = {}): Promise<void> {
  const mode = getDemoMode()
  await new Promise((resolve) =>
    setTimeout(resolve, mode === 'slow' ? SLOW_LATENCY_MS : LATENCY_MS),
  )
  signal?.throwIfAborted()

  if (canFail && mode === 'error') {
    throw new DemoApiError(
      'خطای داخلی سرور. لطفاً چند دقیقه دیگر دوباره تلاش کنید.',
      500,
    )
  }
  if (canFail && mode === 'offline') {
    throw new DemoApiError(
      'اتصال اینترنت برقرار نیست. لطفاً اتصال خود را بررسی کنید.',
      0,
    )
  }
}
