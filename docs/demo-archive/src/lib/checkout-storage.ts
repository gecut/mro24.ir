export type CheckoutStep = 'details' | 'payment'

export interface CheckoutDraft {
  step: CheckoutStep
  selectedShippingId: string
  discountCode: string
  appliedDiscount: number
  orderNotes: string
  guestRecipientName: string
  guestAddressTitle: string
  guestCity: string
  guestFullAddress: string
}

const CHECKOUT_DRAFT_KEY = 'mro_checkout_draft_v1'
const CHECKOUT_DRAFT_EVENT = 'mro-checkout-draft-updated'
const AUTH_RETURN_PATH_KEY = 'mro_auth_return_path_v1'

export const DEFAULT_CHECKOUT_DRAFT: CheckoutDraft = {
  step: 'details',
  selectedShippingId: 'ship-express',
  discountCode: '',
  appliedDiscount: 0,
  orderNotes: '',
  guestRecipientName: '',
  guestAddressTitle: 'منزل',
  guestCity: '',
  guestFullAddress: '',
}

let cachedRaw: string | null | undefined = undefined
let cachedSnapshot: CheckoutDraft = DEFAULT_CHECKOUT_DRAFT

function parseDraft(raw: string | null): CheckoutDraft {
  if (!raw) return DEFAULT_CHECKOUT_DRAFT
  try {
    const parsed = JSON.parse(raw) as Partial<CheckoutDraft> | null
    if (!parsed || typeof parsed !== 'object') return DEFAULT_CHECKOUT_DRAFT
    return {
      step: parsed.step === 'payment' ? 'payment' : 'details',
      selectedShippingId:
        typeof parsed.selectedShippingId === 'string' &&
        parsed.selectedShippingId
          ? parsed.selectedShippingId
          : DEFAULT_CHECKOUT_DRAFT.selectedShippingId,
      discountCode:
        typeof parsed.discountCode === 'string' ? parsed.discountCode : '',
      appliedDiscount:
        typeof parsed.appliedDiscount === 'number' &&
        Number.isFinite(parsed.appliedDiscount)
          ? parsed.appliedDiscount
          : 0,
      orderNotes:
        typeof parsed.orderNotes === 'string' ? parsed.orderNotes : '',
      guestRecipientName:
        typeof parsed.guestRecipientName === 'string'
          ? parsed.guestRecipientName
          : '',
      guestAddressTitle:
        typeof parsed.guestAddressTitle === 'string'
          ? parsed.guestAddressTitle
          : DEFAULT_CHECKOUT_DRAFT.guestAddressTitle,
      guestCity: typeof parsed.guestCity === 'string' ? parsed.guestCity : '',
      guestFullAddress:
        typeof parsed.guestFullAddress === 'string'
          ? parsed.guestFullAddress
          : '',
    }
  } catch {
    return DEFAULT_CHECKOUT_DRAFT
  }
}

export function getCheckoutDraftSnapshot(): CheckoutDraft {
  if (typeof window === 'undefined') return DEFAULT_CHECKOUT_DRAFT
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_DRAFT_KEY)
    if (raw === cachedRaw) return cachedSnapshot
    cachedRaw = raw
    cachedSnapshot = parseDraft(raw)
    return cachedSnapshot
  } catch {
    return DEFAULT_CHECKOUT_DRAFT
  }
}

export function getServerCheckoutDraftSnapshot(): CheckoutDraft {
  return DEFAULT_CHECKOUT_DRAFT
}

export function updateCheckoutDraft(patch: Partial<CheckoutDraft>): void {
  if (typeof window === 'undefined') return
  const next: CheckoutDraft = {
    ...getCheckoutDraftSnapshot(),
    ...patch,
  }
  const serialized = JSON.stringify(next)
  cachedRaw = serialized
  cachedSnapshot = next
  try {
    window.sessionStorage.setItem(CHECKOUT_DRAFT_KEY, serialized)
  } catch {
    // Ignore private-mode / quota errors
  }
  window.dispatchEvent(new Event(CHECKOUT_DRAFT_EVENT))
}

export function clearCheckoutDraft(): void {
  if (typeof window === 'undefined') return
  cachedRaw = null
  cachedSnapshot = DEFAULT_CHECKOUT_DRAFT
  try {
    window.sessionStorage.removeItem(CHECKOUT_DRAFT_KEY)
  } catch {
    // Ignore storage access errors
  }
  window.dispatchEvent(new Event(CHECKOUT_DRAFT_EVENT))
}

export function subscribeCheckoutDraft(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const handleChange = () => callback()
  window.addEventListener(CHECKOUT_DRAFT_EVENT, handleChange)
  return () => {
    window.removeEventListener(CHECKOUT_DRAFT_EVENT, handleChange)
  }
}

export function saveAuthReturnPath(path: string): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(AUTH_RETURN_PATH_KEY, path)
  } catch {
    // Ignore storage access errors
  }
}

export function consumeAuthReturnPath(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.sessionStorage.getItem(AUTH_RETURN_PATH_KEY)
    window.sessionStorage.removeItem(AUTH_RETURN_PATH_KEY)
    return value
  } catch {
    return null
  }
}
