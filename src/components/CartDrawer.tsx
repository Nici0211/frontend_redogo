import { useState } from 'react'
import type { SyntheticEvent } from 'react'
import { Box, Button, Drawer, IconButton, TextField, Typography } from '@mui/material'
import { formatPrice } from '../services/menuService'
import { MAX_COUPON_LENGTH, MAX_QUANTITY } from '../services/cartService'
import type { Cart, CartItem } from '../services/cartService'

const C = {
  bg: '#18181b',
  surface: '#27272a',
  surface2: '#3f3f46',
  border: 'rgba(255,255,255,0.08)',
  red: '#e8000d',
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
}

/** US7: Warenkorb ansehen, Menge ändern und Artikel entfernen. US3: Gutscheincode eingeben. */
export default function CartDrawer({
  open, onClose, cart, updatingId, onRemove, onChangeQuantity,
  couponBusy, couponError, onApplyCoupon, onRemoveCoupon, onClearCouponError,
}: CartDrawerProps) {
  const items = cart?.items ?? []
  const busy = updatingId !== null
  const [couponInput, setCouponInput] = useState('')
  const couponCode = cart?.couponCode ?? null
  const discount = cart?.discountAmount ?? 0

  async function handleApplyCoupon(e: SyntheticEvent) {
    e.preventDefault()
    const code = couponInput.trim()
    if (!code || couponBusy) return
    if (await onApplyCoupon(code)) setCouponInput('')
  }

  const stepperSx = {
    color: C.ink, bgcolor: C.surface2, borderRadius: '8px', width: 32, height: 32,
    fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.2rem', lineHeight: 1,
    '&:hover': { bgcolor: '#52525b' },
    '&.Mui-disabled': { color: C.muted, opacity: 0.5 },
  }

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{ paper: { sx: { bgcolor: C.bg, width: { xs: '100%', sm: 420 }, p: 3 } } }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography
          component="h2"
          sx={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: '2rem', textTransform: 'uppercase', color: C.ink }}
        >
          Warenkorb
        </Typography>
        <IconButton aria-label="Warenkorb schließen" onClick={onClose} sx={{ color: C.muted }}>
          ✕
        </IconButton>
      </Box>

      {items.length === 0 ? (
        <Typography sx={{ fontFamily: FONT_BODY, color: C.muted }}>Dein Warenkorb ist leer.</Typography>
      ) : (
        <>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'flex', flexDirection: 'column', gap: 2, flex: 1, overflowY: 'auto' }}>
            {items.map((item) => {
              const updating = updatingId === item.id
              return (
                <Box
                  key={item.id}
                  component="li"
                  sx={{
                    bgcolor: C.surface, border: `1px solid ${C.border}`, borderRadius: '12px', p: 2,
                    opacity: updating ? 0.6 : 1,
                  }}
                >
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mb: 1.5 }}>
                    <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.ink }}>{item.name}</Typography>
                    <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.2rem', color: C.red, whiteSpace: 'nowrap' }}>
                      {formatPrice(item.lineTotal)}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <IconButton
                      aria-label={`Menge von ${item.name} verringern`}
                      disabled={busy}
                      onClick={() => onChangeQuantity(item, item.quantity - 1)}
                      sx={stepperSx}
                    >
                      −
                    </IconButton>
                    <Typography
                      aria-live="polite"
                      sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.1rem', color: C.ink, minWidth: 28, textAlign: 'center' }}
                    >
                      {item.quantity}
                    </Typography>
                    <IconButton
                      aria-label={`Menge von ${item.name} erhöhen`}
                      disabled={busy || item.quantity >= MAX_QUANTITY}
                      onClick={() => onChangeQuantity(item, item.quantity + 1)}
                      sx={stepperSx}
                    >
                      +
                    </IconButton>
                    <Button
                      aria-label={`${item.name} aus dem Warenkorb entfernen`}
                      disabled={busy}
                      onClick={() => onRemove(item)}
                      sx={{
                        ml: 'auto', color: C.muted, fontFamily: FONT_BODY, fontWeight: 700, textTransform: 'none',
                        '&:hover': { color: C.red, bgcolor: 'transparent' },
                      }}
                    >
                      Entfernen
                    </Button>
                  </Box>
                </Box>
              )
            })}
          </Box>

          {/* US3: Gutscheincode */}
          <Box sx={{ pt: 3, mt: 3, borderTop: `1px solid ${C.border}` }}>
            {couponCode ? (
              <Box
                sx={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2,
                  bgcolor: C.surface, border: `1px solid ${C.border}`, borderRadius: '12px', px: 2, py: 1.5,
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
                      fontFamily: FONT_BODY, color: C.ink, bgcolor: C.surface2, borderRadius: '8px',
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
                    bgcolor: C.red, color: '#fff', fontFamily: FONT_DISPLAY, fontWeight: 800, letterSpacing: '0.05em',
                    textTransform: 'uppercase', px: 2.5, minHeight: 40, borderRadius: '8px', whiteSpace: 'nowrap',
                    '&:hover': { bgcolor: '#c4000b' },
                    '&.Mui-disabled': { bgcolor: C.surface2, color: C.muted },
                  }}
                >
                  Einlösen
                </Button>
              </Box>
            )}
          </Box>

          <Box sx={{ pt: 3, mt: 3, borderTop: `1px solid ${C.border}` }}>
            {couponCode && discount > 0 && (
              <>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1 }}>
                  <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.muted }}>Zwischensumme</Typography>
                  <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.ink }}>
                    {formatPrice(cart?.subtotal ?? 0)}
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 2 }}>
                  <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.success }}>
                    Rabatt ({couponCode})
                  </Typography>
                  <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.success }}>
                    −{formatPrice(discount)}
                  </Typography>
                </Box>
              </>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.muted }}>Gesamtpreis</Typography>
              <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.8rem', color: C.red }}>
                {formatPrice(cart?.totalPrice ?? 0)}
              </Typography>
            </Box>
          </Box>
        </>
      )}
    </Drawer>
  )
}
