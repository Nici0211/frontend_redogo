import { useCallback, useEffect, useState } from 'react'
import type { Order, OrderStatus } from './cartService'

/** US12: Kontodaten, wie sie das Backend liefert (GET /api/users/{id}) - ohne Passwort. */
export interface Account {
  id: number
  vorname: string
  nachname: string
  email: string
  telefon: string | null
  strasse: string
  hausnummer: string
  plz: string
  ort: string
  role: 'USER' | 'ADMIN'
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  RECEIVED: 'Eingegangen',
  PREPARING: 'In Zubereitung',
  READY: 'Bereit zur Abholung',
  COMPLETED: 'Abgeholt',
  CANCELLED: 'Storniert',
}

class AccountApiError extends Error {}

async function toApiError(res: Response): Promise<AccountApiError> {
  try {
    const body = (await res.json()) as { message?: string }
    if (body.message) return new AccountApiError(body.message)
  } catch {
    // kein JSON-Body - weiter mit Standardtext
  }
  return new AccountApiError(
    res.status === 404
      ? 'Dein Konto wurde nicht gefunden. Bitte melde dich erneut an.'
      : 'Deine Daten konnten nicht geladen werden. Bitte versuche es erneut.',
  )
}

const userUrl = (userId: number) => `/api/users/${encodeURIComponent(String(userId))}`

export async function fetchAccount(userId: number, signal?: AbortSignal): Promise<Account> {
  const res = await fetch(userUrl(userId), { signal })
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as Account
}

// Backend: GET /api/users/{userId}/orders - eigene Bestellungen, die neueste zuerst
export async function fetchOrders(userId: number, signal?: AbortSignal): Promise<Order[]> {
  const res = await fetch(`${userUrl(userId)}/orders`, { signal })
  if (!res.ok) throw await toApiError(res)
  return (await res.json()) as Order[]
}

export const formatOrderDate = (iso: string) => {
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('de-AT', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

interface AccountResult {
  userId: number
  account: Account | null
  orders: Order[]
  error: string | null
}

export function useAccount(userId: number | null) {
  const [result, setResult] = useState<AccountResult | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (userId === null) return
    const controller = new AbortController()

    Promise.all([fetchAccount(userId, controller.signal), fetchOrders(userId, controller.signal)])
      .then(([account, orders]) => setResult({ userId, account, orders, error: null }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setResult({
          userId,
          account: null,
          orders: [],
          error: err instanceof AccountApiError ? err.message : 'Server nicht erreichbar. Bitte versuche es später.',
        })
      })

    return () => controller.abort()
  }, [userId, attempt])

  const retry = useCallback(() => {
    setResult(null)
    setAttempt((n) => n + 1)
  }, [])

  const current = result && result.userId === userId ? result : null
  return {
    account: current?.account ?? null,
    orders: current?.orders ?? [],
    error: current?.error ?? null,
    loading: userId !== null && current === null,
    retry,
  }
}
