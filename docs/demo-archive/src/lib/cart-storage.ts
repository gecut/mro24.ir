export interface LocalCartEntry {
  productId: string
  variantId: string
  quantity: number
}

export const CART_STORAGE_KEY = 'mro_cart_v1'
const CART_CHANGE_EVENT = 'mro-cart-updated'
const EMPTY_CART: LocalCartEntry[] = []

let cachedRaw: string | null | undefined = undefined
let cachedSnapshot: LocalCartEntry[] = EMPTY_CART

function parseEntries(raw: string | null): LocalCartEntry[] {
  if (!raw) return EMPTY_CART
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return EMPTY_CART
    return parsed.filter(
      (item): item is LocalCartEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as LocalCartEntry).productId === 'string' &&
        typeof (item as LocalCartEntry).variantId === 'string' &&
        typeof (item as LocalCartEntry).quantity === 'number' &&
        (item as LocalCartEntry).quantity > 0,
    )
  } catch {
    return EMPTY_CART
  }
}

/**
 * Returns a referentially stable snapshot for React 19 useSyncExternalStore.
 */
export function getLocalCartSnapshot(): LocalCartEntry[] {
  if (typeof window === 'undefined') return EMPTY_CART
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY)
    if (raw === cachedRaw) {
      return cachedSnapshot
    }
    cachedRaw = raw
    cachedSnapshot = parseEntries(raw)
    return cachedSnapshot
  } catch {
    return EMPTY_CART
  }
}

export function getServerCartSnapshot(): LocalCartEntry[] {
  return EMPTY_CART
}

export function writeLocalCart(entries: LocalCartEntry[]): void {
  if (typeof window === 'undefined') return
  const clean = entries.filter((item) => item.quantity > 0)
  const serialized = JSON.stringify(clean)
  cachedRaw = serialized
  cachedSnapshot = clean
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, serialized)
  } catch {
    // Ignore quota/private-mode storage errors while keeping in-memory cache synced
  }
  window.dispatchEvent(new Event(CART_CHANGE_EVENT))
}

export function clearLocalCart(): void {
  if (typeof window === 'undefined') return
  cachedRaw = null
  cachedSnapshot = EMPTY_CART
  try {
    window.localStorage.removeItem(CART_STORAGE_KEY)
  } catch {
    // Ignore storage access errors
  }
  window.dispatchEvent(new Event(CART_CHANGE_EVENT))
}

export function subscribeLocalCart(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CART_STORAGE_KEY) {
      cachedRaw = undefined
      callback()
    }
  }

  const handleLocalChange = () => {
    callback()
  }

  window.addEventListener('storage', handleStorage)
  window.addEventListener(CART_CHANGE_EVENT, handleLocalChange)

  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener(CART_CHANGE_EVENT, handleLocalChange)
  }
}
