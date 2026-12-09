import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { Box, Button, Drawer, IconButton, TextField, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { formatPrice } from '../services/menuService'
import { MAX_COUPON_LENGTH, MAX_QUANTITY } from '../services/cartService'
import type { Cart, CartItem, Order } from '../services/cartService'
import QuantityStepper from './QuantityStepper'
import { ArrowLeftIcon, ArrowRightIcon, CartIcon, CheckCircleIcon, CloseIcon, TrashIcon } from './icons'

const DELIVERY_SERVICES = [
  {
    id: 'lieferando',
    name: 'Lieferando',
    description: 'Österreichs größter Lieferdienst',
    color: '#FF8000',
    bgColor: 'rgba(255,128,0,0.10)',
    borderColor: 'rgba(255,128,0,0.35)',
    url: 'https://www.lieferando.at',
    logo: '🛵',
  },
  {
    id: 'wolt',
    name: 'Wolt',
    description: 'Schnelle Lieferung in deiner Stadt',
    color: '#009DE0',
    bgColor: 'rgba(0,157,224,0.10)',
    borderColor: 'rgba(0,157,224,0.35)',
    url: 'https://wolt.com/de/aut',
    logo: '🚴',
  },
  {
    id: 'mjam',
    name: 'mjam',
    description: 'Essen bestellen leicht gemacht',
    color: '#E5004C',
    bgColor: 'rgba(229,0,76,0.10)',
    borderColor: 'rgba(229,0,76,0.35)',
    url: 'https://www.mjam.net',
    logo: '🍔',
  },
  {
    id: 'foodora',
    name: 'foodora',
    description: 'Dein lokaler Lieferpartner',
    color: '#D70F64',
    bgColor: 'rgba(215,15,100,0.10)',
    borderColor: 'rgba(215,15,100,0.35)',
    url: 'https://www.foodora.at',
    logo: '🏍️',
  },
] as const

const C = {
  bg: '#18181b',
  surface: '#27272a',
  surface2: '#3f3f46',
  border: 'rgba(255,255,255,0.08)',
  red: '#e8000d',
  redDark: '#c4000b',
  ink: '#f4f4f5',
  muted: '#a1a1aa',
  error: '#f87171',
  success: '#4ade80',
}
const FONT_DISPLAY = "'Barlow Condensed', sans-serif"
const FONT_BODY = "'Nunito', sans-serif"

interface CartDrawerProps {
  open: boolean
  onClose: () => void
  cart: Cart | null
  updatingId: number | null // Position, die gerade geändert/entfernt wird
  onRemove: (item: CartItem) => void
  onChangeQuantity: (item: CartItem, quantity: number) => void
  couponBusy: boolean // Gutschein wird gerade eingelöst oder entfernt
  couponError: string | null // Fehlermeldung zum zuletzt eingegebenen Code
  onApplyCoupon: (code: string) => Promise<boolean>
  onRemoveCoupon: () => void
  onClearCouponError: () => void
  placing: boolean // US5: Bestellung wird gerade abgeschickt
  orderError: string | null // US5: Fehlermeldung zur Bestellung
  onClearOrderError: () => void
  onPlaceOrder: (note: string) => Promise<boolean>
  lastOrder: Order | null // US5: gerade aufgegebene Bestellung -> Bestätigung statt Warenkorb
}

type Step = 'cart' | 'delivery'

const primaryButtonSx = {
  bgcolor: C.red, color: '#fff', fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.2rem',
  letterSpacing: '0.05em', textTransform: 'uppercase', minHeight: 52, borderRadius: '12px',
  boxShadow: '0 6px 20px rgba(232,0,13,0.28)',
  '&:hover': { bgcolor: C.redDark },
  '&.Mui-disabled': { bgcolor: C.surface2, color: C.muted, boxShadow: 'none' },
  '&.Mui-focusVisible': { outline: '2px solid #fff', outlineOffset: 2 },
} as const

const plainIconButtonSx = {
  color: C.muted, width: 40, height: 40,
  '&:hover': { color: C.ink, bgcolor: 'rgba(255,255,255,0.06)' },
  '&.Mui-focusVisible': { outline: '2px solid #fff', outlineOffset: 2 },
} as const

function SummaryRow({ label, value, color = C.muted, valueColor = C.ink }: {
  label: string
  value: string
  color?: string
  valueColor?: string
}) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 0.75 }}>
      <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color }}>{label}</Typography>
      <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: valueColor }}>{value}</Typography>
    </Box>
  )
}

/** Zwischensumme, Rabatt und Gesamtpreis. Zwischensumme und Rabatt erscheinen nur mit eingelöstem Gutschein. */
function PriceSummary({ subtotal, discount, couponCode, total }: {
  subtotal: number
  discount: number
  couponCode: string | null
  total: number
}) {
  return (
    <Box>
      {couponCode && discount > 0 && (
        <Box sx={{ mb: 1.5 }}>
          <SummaryRow label="Zwischensumme" value={formatPrice(subtotal)} />
          <SummaryRow label={`Rabatt (${couponCode})`} value={`−${formatPrice(discount)}`} color={C.success} valueColor={C.success} />
        </Box>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 800, color: C.ink }}>Gesamtpreis</Typography>
        <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '2rem', lineHeight: 1, color: C.red }}>
          {formatPrice(total)}
        </Typography>
      </Box>
    </Box>
  )
}

/**
 * US7: Warenkorb ansehen, Menge ändern und Artikel entfernen. US3: Gutscheincode eingeben.
 * US5: Warenkorb bestellen (Warenkorb -> Bestellung prüfen -> Bestätigung).
 */
export default function CartDrawer({
  open, onClose, cart, updatingId, onRemove, onChangeQuantity,
  couponBusy, couponError, onApplyCoupon, onRemoveCoupon, onClearCouponError,
  onClearOrderError, lastOrder,
}: CartDrawerProps) {
  const items = cart?.items ?? []
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0)
  const busy = updatingId !== null
  const [couponInput, setCouponInput] = useState('')
  const [step, setStep] = useState<Step>('cart')
  const couponCode = cart?.couponCode ?? null
  const discount = cart?.discountAmount ?? 0
  const subtotal = cart?.subtotal ?? 0
  const total = cart?.totalPrice ?? 0

  async function handleApplyCoupon(e: SyntheticEvent) {
    e.preventDefault()
    const code = couponInput.trim()
    if (!code || couponBusy) return
    if (await onApplyCoupon(code)) setCouponInput('')
  }

  function goToDelivery() {
    setStep('delivery')
  }

  function backToCart() {
    onClearOrderError()
    setStep('cart')
  }

  function handleClose() {
    onClearOrderError()
    setStep('cart')
    onClose()
  }

  const header = (title: string, onBack?: () => void) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
      {onBack && (
        <IconButton aria-label="Zurück zum Warenkorb" onClick={onBack} sx={{ ...plainIconButtonSx, ml: -1 }}>
          <ArrowLeftIcon />
        </IconButton>
      )}
      <Typography
        component="h2"
        sx={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: '2rem', lineHeight: 1, textTransform: 'uppercase', color: C.ink }}
      >
        {title}
      </Typography>
      {!onBack && itemCount > 0 && !lastOrder && (
        <Box
          component="span"
          sx={{
            fontFamily: FONT_BODY, fontWeight: 800, fontSize: '0.8rem', color: '#fff', bgcolor: C.red,
            borderRadius: '999px', minWidth: 24, height: 24, px: 0.75,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          {itemCount}
        </Box>
      )}
      <IconButton aria-label="Warenkorb schließen" onClick={handleClose} sx={{ ...plainIconButtonSx, ml: 'auto', mr: -1 }}>
        <CloseIcon />
      </IconButton>
    </Box>
  )

  // ───────────── Bestätigung nach erfolgreicher Bestellung ─────────────
  const confirmationView = lastOrder && (
    <>
      {header('Bestellung')}
      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        <Box sx={{ textAlign: 'center', pt: 2, pb: 4 }}>
          <Box sx={{ color: C.success, display: 'inline-flex', mb: 1.5 }}>
            <CheckCircleIcon />
          </Box>
          <Typography
            role="status"
            sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.9rem', textTransform: 'uppercase', color: C.ink, lineHeight: 1.1 }}
          >
            Danke für deine Bestellung!
          </Typography>
          <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, mt: 1 }}>
            Bestellung #{lastOrder.id} bei {lastOrder.restaurantName} ist eingegangen.
          </Typography>
        </Box>

        <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, bgcolor: C.surface, border: `1px solid ${C.border}`, borderRadius: '12px' }}>
          {lastOrder.items.map((item, index) => (
            <Box
              key={item.id}
              component="li"
              sx={{
                display: 'flex', justifyContent: 'space-between', gap: 2, px: 2, py: 1.5,
                borderTop: index === 0 ? 'none' : `1px solid ${C.border}`,
              }}
            >
              <Typography sx={{ fontFamily: FONT_BODY, color: C.ink }}>
                <Box component="span" sx={{ fontWeight: 800 }}>{item.quantity}×</Box> {item.name}
              </Typography>
              <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.muted, whiteSpace: 'nowrap' }}>
                {formatPrice(item.lineTotal)}
              </Typography>
            </Box>
          ))}
        </Box>

        {lastOrder.note && (
          <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.92rem', mt: 2 }}>
            <Box component="span" sx={{ fontWeight: 800, color: C.ink }}>Deine Anmerkung:</Box> {lastOrder.note}
          </Typography>
        )}
      </Box>

      <Box sx={{ pt: 3, mt: 3, borderTop: `1px solid ${C.border}` }}>
        <PriceSummary
          subtotal={lastOrder.subtotal}
          discount={lastOrder.discountAmount}
          couponCode={lastOrder.couponCode}
          total={lastOrder.totalPrice}
        />
        <Button fullWidth onClick={handleClose} sx={{ ...primaryButtonSx, mt: 3 }}>
          Weiter stöbern
        </Button>
        <Button
          fullWidth
          component={Link}
          to="/account"
          onClick={handleClose}
          sx={{
            mt: 1.5, color: C.muted, fontFamily: FONT_BODY, fontWeight: 700, textTransform: 'none',
            '&:hover': { color: C.ink, bgcolor: 'rgba(255,255,255,0.06)' },
          }}
        >
          Meine Bestellungen ansehen
        </Button>
      </Box>
    </>
  )

  // ───────────── Leerer Warenkorb ─────────────
  const emptyView = (
    <>
      {header('Warenkorb')}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 1.5, pb: 8 }}>
        <Box sx={{ color: C.surface2, display: 'inline-flex' }}><CartIcon size={64} /></Box>
        <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.5rem', textTransform: 'uppercase', color: C.ink }}>
          Dein Warenkorb ist leer
        </Typography>
        <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, maxWidth: 260 }}>
          Lege Gerichte oder Menüs hinein und bestelle in wenigen Klicks.
        </Typography>
      </Box>
    </>
  )

  // ───────────── Abholservice wählen ─────────────
  const deliveryView = (
    <>
      {header('Abholservice', backToCart)}
      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, mb: 3, fontSize: '0.95rem' }}>
          Wähle einen Abholservice, über den du bestellen möchtest.
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {DELIVERY_SERVICES.map((service) => (
            <Box
              key={service.id}
              component="a"
              href={service.url}
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                display: 'flex', alignItems: 'center', gap: 2,
                bgcolor: service.bgColor,
                border: `1px solid ${service.borderColor}`,
                borderRadius: '14px', p: 2,
                textDecoration: 'none', cursor: 'pointer',
                transition: 'transform 0.12s, box-shadow 0.12s',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: `0 6px 20px ${service.bgColor}`,
                  border: `1px solid ${service.color}`,
                },
              }}
            >
              <Box
                sx={{
                  width: 52, height: 52, borderRadius: '12px',
                  bgcolor: service.bgColor,
                  border: `1px solid ${service.borderColor}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.6rem', flexShrink: 0,
                }}
              >
                {service.logo}
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  sx={{
                    fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: '1.3rem',
                    textTransform: 'uppercase', color: service.color, lineHeight: 1,
                  }}
                >
                  {service.name}
                </Typography>
                <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.85rem', mt: 0.3 }}>
                  {service.description}
                </Typography>
              </Box>
              <Box sx={{ color: service.color, display: 'flex', flexShrink: 0 }}>
                <ArrowRightIcon />
              </Box>
            </Box>
          ))}
        </Box>

        <Box
          sx={{
            mt: 3, p: 2,
            bgcolor: 'rgba(255,255,255,0.03)',
            border: `1px solid ${C.border}`,
            borderRadius: '12px',
          }}
        >
          <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.82rem', textAlign: 'center' }}>
            Du wirst zum jeweiligen Service weitergeleitet, um deine Bestellung abzuschließen.
          </Typography>
        </Box>
      </Box>

      <Box sx={{ pt: 3, mt: 3, borderTop: `1px solid ${C.border}` }}>
        <PriceSummary subtotal={subtotal} discount={discount} couponCode={couponCode} total={total} />
      </Box>
    </>
  )

  // ───────────── Warenkorb ─────────────
  const cartView = (
    <>
      {header('Warenkorb')}

      <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'flex', flexDirection: 'column', gap: 1.5, flex: 1, overflowY: 'auto' }}>
        {items.map((item) => {
          const updating = updatingId === item.id
          return (
            <Box
              key={item.id}
              component="li"
              sx={{
                bgcolor: C.surface, border: `1px solid ${C.border}`, borderRadius: '14px', p: 2,
                opacity: updating ? 0.6 : 1, transition: 'opacity 0.15s',
              }}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 1.5 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 800, color: C.ink, lineHeight: 1.3 }}>{item.name}</Typography>
                  <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 600, fontSize: '0.85rem', color: C.muted }}>
                    {formatPrice(item.unitPrice)} pro Stück
                  </Typography>
                </Box>
                <IconButton
                  aria-label={`${item.name} aus dem Warenkorb entfernen`}
                  disabled={busy}
                  onClick={() => onRemove(item)}
                  sx={{ ...plainIconButtonSx, width: 36, height: 36, mt: -0.5, mr: -0.75, '&:hover': { color: C.red, bgcolor: 'rgba(232,0,13,0.1)' } }}
                >
                  <TrashIcon />
                </IconButton>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                <QuantityStepper
                  size="sm"
                  value={item.quantity}
                  label={`Menge für ${item.name}`}
                  disableDecrease={busy}
                  disableIncrease={busy || item.quantity >= MAX_QUANTITY}
                  onDecrease={() => onChangeQuantity(item, item.quantity - 1)}
                  onIncrease={() => onChangeQuantity(item, item.quantity + 1)}
                />
                <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.35rem', color: C.red, whiteSpace: 'nowrap' }}>
                  {formatPrice(item.lineTotal)}
                </Typography>
              </Box>
            </Box>
          )
        })}

        {/* US3: Gutscheincode */}
        <Box component="li" sx={{ mt: 1 }}>
          {couponCode ? (
            <Box
              sx={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2,
                bgcolor: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.35)', borderRadius: '12px', px: 2, py: 1,
              }}
            >
              <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.success, wordBreak: 'break-all' }}>
                Gutschein {couponCode} eingelöst
              </Typography>
              <Button
                aria-label={`Gutschein ${couponCode} entfernen`}
                disabled={couponBusy}
                onClick={onRemoveCoupon}
                sx={{
                  color: C.muted, fontFamily: FONT_BODY, fontWeight: 700, textTransform: 'none', whiteSpace: 'nowrap',
                  '&:hover': { color: C.red, bgcolor: 'transparent' },
                }}
              >
                Entfernen
              </Button>
            </Box>
          ) : (
            <Box
              component="form"
              onSubmit={(e: SyntheticEvent) => { void handleApplyCoupon(e) }}
              noValidate
              sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}
            >
              <TextField
                label="Gutscheincode"
                value={couponInput}
                onChange={(e) => {
                  setCouponInput(e.target.value)
                  if (couponError) onClearCouponError()
                }}
                error={couponError !== null}
                helperText={couponError ?? undefined}
                size="small"
                fullWidth
                autoComplete="off"
                slotProps={{
                  htmlInput: { maxLength: MAX_COUPON_LENGTH, autoCapitalize: 'characters', spellCheck: false },
                  formHelperText: { role: 'alert' },
                }}
                sx={{
                  '& .MuiInputLabel-root': { fontFamily: FONT_BODY, color: C.muted },
                  '& .MuiInputLabel-root.Mui-focused': { color: C.ink },
                  '& .MuiOutlinedInput-root': {
                    fontFamily: FONT_BODY, color: C.ink, bgcolor: C.surface, borderRadius: '10px',
                    '& fieldset': { borderColor: C.border },
                    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.22)' },
                    '&.Mui-focused fieldset': { borderColor: C.red, borderWidth: '2px' },
                  },
                  '& .MuiFormHelperText-root': { fontFamily: FONT_BODY, color: C.error, mx: 0 },
                }}
              />
              <Button
                type="submit"
                disabled={couponBusy || couponInput.trim() === ''}
                sx={{
                  bgcolor: C.surface2, color: C.ink, fontFamily: FONT_DISPLAY, fontWeight: 800, letterSpacing: '0.05em',
                  textTransform: 'uppercase', px: 2.5, minHeight: 40, borderRadius: '10px', whiteSpace: 'nowrap',
                  '&:hover': { bgcolor: C.red },
                  '&.Mui-disabled': { bgcolor: C.surface, color: C.muted },
                }}
              >
                Einlösen
              </Button>
            </Box>
          )}
        </Box>
      </Box>

      <Box sx={{ pt: 3, mt: 3, borderTop: `1px solid ${C.border}` }}>
        <PriceSummary subtotal={subtotal} discount={discount} couponCode={couponCode} total={total} />
        <Button
          fullWidth
          disabled={busy || couponBusy}
          onClick={goToDelivery}
          endIcon={<ArrowRightIcon />}
          sx={{ ...primaryButtonSx, mt: 3 }}
        >
          Abholservice wählen
        </Button>
      </Box>
    </>
  )

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={handleClose}
      slotProps={{
        paper: {
          sx: {
            bgcolor: C.bg, width: { xs: '100%', sm: 440 }, p: 3,
            pb: 'max(24px, env(safe-area-inset-bottom))',
            display: 'flex', flexDirection: 'column',
            backgroundImage: 'none',
          },
        },
      }}
    >
      {lastOrder
        ? confirmationView
        : items.length === 0
          ? emptyView
          : step === 'delivery'
            ? deliveryView
            : cartView}
    </Drawer>
  )
}
