import { useCallback, useEffect, useState } from 'react'
import { getUserId } from './userSession'

export type CartItemType = 'DISH' | 'MENU'

export interface CartItem {
  id: number
  type: CartItemType
  itemId: number
  name: string
  unitPrice: number
  quantity: number
  lineTotal: number
}

export interface Cart {
  id: number | null
  userId: number
  items: CartItem[]
  totalPrice: number // zu zahlender Betrag (nach Abzug des Gutscheins)
  subtotal: number // Warenwert vor Gutschein
  couponCode: string | null // US3: eingelöster Gutschein, sonst null
  discountAmount: number // US3: Rabatt durch den Gutschein (0 ohne Gutschein)
}

// US5: aufgegebene Bestellung
export interface OrderItem {
  id: number
  type: CartItemType
  name: string
  unitPrice: number
  quantity: number
  lineTotal: number
}

export type OrderStatus = 'RECEIVED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED'

export interface Order {
  id: number
  userId: number
  restaurantId: number | null
  restaurantName: string
  status: OrderStatus
  orderedAt: string
  note: string | null
  items: OrderItem[]
  subtotal: number
  couponCode: string | null
  discountAmount: number
  totalPrice: number
}

export interface CartNotice {
  severity: 'success' | 'error'
  message: string
}

/** Entspricht MAX_QUANTITY_PER_ITEM im ShoppingCartService (Backend). */
export const MAX_QUANTITY = 99

/** Entspricht der Längenprüfung in ApplyCouponRequestDto (Backend). */
export const MAX_COUPON_LENGTH = 40

/** Entspricht der Längenprüfung in PlaceOrderRequestDto (Backend). */
export const MAX_ORDER_NOTE_LENGTH = 300

// Backend: GET/POST /api/users/{userId}/cart (POST an /items)
const cartUrl = (userId: number) => `/api/users/${encodeURIComponent(String(userId))}/cart`

class CartApiError extends Error {}

// Das Backend liefert Fehler als {"status": 409, "message": "..."} - die Meldung zeigen wir dem Kunden direkt.
async function toApiError(res: Response): Promise<CartApiError> {
  try {
    const body = (await res.json()) as { message?: string }
    if (body.message) return new CartApiError(body.message)
  } catch {
    // kein JSON-Body - weiter mit Standardtext
  }
  return new CartApiError(
    res.status === 404
      ? 'Der Artikel oder Benutzer wurde nicht gefunden.'
      : 'Der Warenkorb konnte nicht aktualisiert werden. Bitte versuche es erneut.',
  )
}

export async function fetchCart(userId: number, signal?: AbortSignal): Promise<Cart> {
  const res = await fetch(cartUrl(userId), { signal })
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as Cart
}

export async function addToCart(
  userId: number,
  type: CartItemType,
  itemId: number,
  quantity: number,
): Promise<Cart> {
  const res = await fetch(`${cartUrl(userId)}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, itemId, quantity }),
  })
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as Cart
}

// US7: Position entfernen. cartItemId ist CartItem.id (die Position im Warenkorb), nicht CartItem.itemId (Gericht/Menü).
export async function removeFromCart(userId: number, cartItemId: number): Promise<Cart> {
  const res = await fetch(`${cartUrl(userId)}/items/${encodeURIComponent(String(cartItemId))}`, { method: 'DELETE' })
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as Cart
}

// US7: Menge setzen - Menge 0 entfernt die Position (macht das Backend).
export async function updateCartItemQuantity(userId: number, cartItemId: number, quantity: number): Promise<Cart> {
  const res = await fetch(`${cartUrl(userId)}/items/${encodeURIComponent(String(cartItemId))}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  })
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as Cart
}

// US3: Gutscheincode einlösen (ersetzt einen bereits eingelösten Gutschein)
export async function applyCouponCode(userId: number, code: string): Promise<Cart> {
  const res = await fetch(`${cartUrl(userId)}/coupon`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as Cart
}

// US3: eingelösten Gutschein wieder entfernen
export async function removeCouponCode(userId: number): Promise<Cart> {
  const res = await fetch(`${cartUrl(userId)}/coupon`, { method: 'DELETE' })
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as Cart
}

// US5: Warenkorb bestellen. Backend: POST /api/users/{userId}/orders - der Warenkorb ist danach leer.
export async function placeOrderRequest(userId: number, note: string): Promise<Order> {
  const res = await fetch(`/api/users/${encodeURIComponent(String(userId))}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note: note.trim() === '' ? null : note.trim() }),
  })
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as Order
}

const emptyCart = (userId: number): Cart => ({
  id: null, userId, items: [], totalPrice: 0, subtotal: 0, couponCode: null, discountAmount: 0,
})

export const cartItemCount = (cart: Cart | null) =>
  cart ? cart.items.reduce((sum, i) => sum + i.quantity, 0) : 0

export function useCart() {
  const userId = getUserId()
  const [cart, setCart] = useState<Cart | null>(null)
  const [addingKey, setAddingKey] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<number | null>(null) // CartItem.id, das gerade geändert/entfernt wird
  const [notice, setNotice] = useState<CartNotice | null>(null)
  const [couponBusy, setCouponBusy] = useState(false)
  const [couponError, setCouponError] = useState<string | null>(null) // Fehlermeldung zum Gutscheincode (direkt am Eingabefeld)
  const [placing, setPlacing] = useState(false) // US5: Bestellung wird gerade abgeschickt
  const [orderError, setOrderError] = useState<string | null>(null) // US5: Fehlermeldung zur Bestellung (direkt im Warenkorb)
  const [lastOrder, setLastOrder] = useState<Order | null>(null) // US5: zuletzt aufgegebene Bestellung (Bestätigung)

  // bestehenden Warenkorb laden, damit die Anzeige auch nach einem Reload stimmt
  useEffect(() => {
    if (userId === null) return
    const controller = new AbortController()
    fetchCart(userId, controller.signal)
      .then(setCart)
      .catch(() => {
        // Ladefehler sind hier nicht kritisch - beim Hinzufügen kommt der Warenkorb ohnehin zurück
      })
    return () => controller.abort()
  }, [userId])

  const add = useCallback(
    async (type: CartItemType, itemId: number, name: string, quantity: number): Promise<boolean> => {
      if (userId === null) {
        setNotice({ severity: 'error', message: 'Bitte registriere dich zuerst, um Artikel in den Warenkorb zu legen.' })
        return false
      }
      setAddingKey(`${type}-${itemId}`)
      try {
        const updated = await addToCart(userId, type, itemId, quantity)
        setCart(updated)
        setNotice({ severity: 'success', message: `${quantity}× ${name} wurde zum Warenkorb hinzugefügt.` })
        return true
      } catch (err) {
        setNotice({
          severity: 'error',
          message: err instanceof CartApiError ? err.message : 'Server nicht erreichbar. Bitte versuche es später.',
        })
        return false
      } finally {
        setAddingKey(null)
      }
    },
    [userId],
  )

  // US7: Artikel entfernen
  const remove = useCallback(
    async (item: CartItem): Promise<boolean> => {
      setUpdatingId(item.id)
      try {
        const updated = await removeFromCart(userId, item.id)
        setCart(updated)
        setNotice({ severity: 'success', message: `${item.name} wurde aus dem Warenkorb entfernt.` })
        return true
      } catch (err) {
        setNotice({
          severity: 'error',
          message: err instanceof CartApiError ? err.message : 'Server nicht erreichbar. Bitte versuche es später.',
        })
        return false
      } finally {
        setUpdatingId(null)
      }
    },
    [userId],
  )

  // US7: Menge einer Position ändern; 0 entfernt den Artikel
  const changeQuantity = useCallback(
    async (item: CartItem, quantity: number): Promise<boolean> => {
      if (quantity <= 0) return remove(item)
      setUpdatingId(item.id)
      try {
        setCart(await updateCartItemQuantity(userId, item.id, Math.min(quantity, MAX_QUANTITY)))
        return true
      } catch (err) {
        setNotice({
          severity: 'error',
          message: err instanceof CartApiError ? err.message : 'Server nicht erreichbar. Bitte versuche es später.',
        })
        return false
      } finally {
        setUpdatingId(null)
      }
    },
    [userId, remove],
  )

  // US3: Gutscheincode einlösen - Fehler (unbekannt, abgelaufen ...) erscheinen direkt am Eingabefeld
  const applyCoupon = useCallback(
    async (code: string): Promise<boolean> => {
      setCouponBusy(true)
      setCouponError(null)
      try {
        const updated = await applyCouponCode(userId, code.trim())
        setCart(updated)
        setNotice({ severity: 'success', message: `Gutschein ${updated.couponCode ?? code.trim()} wurde eingelöst.` })
        return true
      } catch (err) {
        setCouponError(err instanceof CartApiError ? err.message : 'Server nicht erreichbar. Bitte versuche es später.')
        return false
      } finally {
        setCouponBusy(false)
      }
    },
    [userId],
  )

  // US3: Gutschein wieder entfernen
  const removeCoupon = useCallback(async (): Promise<boolean> => {
    setCouponBusy(true)
    setCouponError(null)
    try {
      setCart(await removeCouponCode(userId))
      setNotice({ severity: 'success', message: 'Der Gutschein wurde entfernt.' })
      return true
    } catch (err) {
      setNotice({
        severity: 'error',
        message: err instanceof CartApiError ? err.message : 'Server nicht erreichbar. Bitte versuche es später.',
      })
      return false
    } finally {
      setCouponBusy(false)
    }
  }, [userId])

  // US5: Warenkorb bestellen - Fehler (z. B. Artikel nicht mehr verfügbar) erscheinen direkt im Warenkorb
  const placeOrder = useCallback(
    async (note: string): Promise<boolean> => {
      setPlacing(true)
      setOrderError(null)
      try {
        const order = await placeOrderRequest(userId, note)
        setLastOrder(order)
        setCart(emptyCart(userId))
        return true
      } catch (err) {
        setOrderError(err instanceof CartApiError ? err.message : 'Server nicht erreichbar. Bitte versuche es später.')
        return false
      } finally {
        setPlacing(false)
      }
    },
    [userId],
  )

  const clearOrderError = useCallback(() => setOrderError(null), [])
  const clearLastOrder = useCallback(() => setLastOrder(null), [])

  const clearCouponError = useCallback(() => setCouponError(null), [])
  const clearNotice = useCallback(() => setNotice(null), [])

  return {
    loggedIn: userId !== null, cart, addingKey, updatingId, notice, clearNotice, add, remove, changeQuantity,
    couponBusy, couponError, clearCouponError, applyCoupon, removeCoupon,
    placing, orderError, clearOrderError, lastOrder, clearLastOrder, placeOrder,
  }
}
