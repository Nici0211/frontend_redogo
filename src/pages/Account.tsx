import { useState } from 'react'
import { Box, Button, CircularProgress, Collapse, Container, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { formatPrice } from '../services/menuService'
import { ORDER_STATUS_LABEL, formatOrderDate, useAccount } from '../services/accountService'
import type { Account as AccountData } from '../services/accountService'
import type { Order, OrderStatus } from '../services/cartService'
import { getUserId, getUserName } from '../services/userSession'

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
  amber: '#fbbf24',
}
const FONT_DISPLAY = "'Barlow Condensed', sans-serif"
const FONT_BODY = "'Nunito', sans-serif"

const STATUS_COLOR: Record<OrderStatus, string> = {
  RECEIVED: C.amber,
  PREPARING: C.amber,
  READY: C.success,
  COMPLETED: C.muted,
  CANCELLED: C.error,
}

const primaryLinkSx = {
  bgcolor: C.red, color: '#fff', fontFamily: FONT_DISPLAY, fontWeight: 800, letterSpacing: '0.05em',
  textTransform: 'uppercase', px: 4, py: 1.2, borderRadius: '8px', textDecoration: 'none',
  '&:hover': { bgcolor: C.redDark },
} as const

function SectionTitle({ children }: { children: string }) {
  return (
    <Typography
      component="h2"
      sx={{
        fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: { xs: '1.8rem', md: '2.2rem' },
        textTransform: 'uppercase', letterSpacing: '0.02em', color: C.red, mb: 3,
      }}
    >
      {children}
    </Typography>
  )
}

function DataField({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography component="dt" sx={{ fontFamily: FONT_BODY, fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.06em', color: C.muted, mb: 0.5 }}>
        {label}
      </Typography>
      <Typography component="dd" sx={{ fontFamily: FONT_BODY, fontWeight: 600, color: C.ink, wordBreak: 'break-word' }}>
        {value}
      </Typography>
    </Box>
  )
}

function AccountDetails({ account }: { account: AccountData }) {
  return (
    <Box
      component="dl"
      sx={{
        bgcolor: C.surface, border: `1px solid ${C.border}`, borderRadius: '12px', p: { xs: 3, md: 4 },
        display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 3, m: 0,
      }}
    >
      <DataField label="Name" value={`${account.vorname} ${account.nachname}`} />
      <DataField label="E-Mail" value={account.email} />
      <DataField label="Telefon" value={account.telefon?.trim() ? account.telefon : '–'} />
      <DataField label="Adresse" value={`${account.strasse} ${account.hausnummer}, ${account.plz} ${account.ort}`} />
    </Box>
  )
}

function OrderCard({ order }: { order: Order }) {
  const [open, setOpen] = useState(false)
  const detailsId = `order-details-${order.id}`
  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0)

  return (
    <Box
      component="article"
      sx={{ bgcolor: C.surface, border: `1px solid ${C.border}`, borderRadius: '12px', p: { xs: 2.5, md: 3 } }}
    >
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
        <Box>
          <Typography component="h3" sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.4rem', textTransform: 'uppercase', color: C.ink, lineHeight: 1.1 }}>
            Bestellung #{order.id}
          </Typography>
          <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.92rem', mt: 0.5 }}>
            {order.restaurantName} · {formatOrderDate(order.orderedAt)}
          </Typography>
        </Box>
        <Box
          component="span"
          sx={{
            fontFamily: FONT_BODY, fontWeight: 800, fontSize: '0.8rem', color: STATUS_COLOR[order.status],
            border: `1px solid ${STATUS_COLOR[order.status]}`, borderRadius: '999px', px: 1.5, py: 0.5, whiteSpace: 'nowrap',
          }}
        >
          {ORDER_STATUS_LABEL[order.status]}
        </Box>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, mt: 2 }}>
        <Button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={detailsId}
          sx={{
            color: C.muted, fontFamily: FONT_BODY, fontWeight: 700, textTransform: 'none', px: 0,
            '&:hover': { color: C.ink, bgcolor: 'transparent' },
          }}
        >
          {open ? 'Details ausblenden' : `Details anzeigen (${itemCount} Artikel)`}
        </Button>
        <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.6rem', color: C.red }}>
          {formatPrice(order.totalPrice)}
        </Typography>
      </Box>

      <Collapse in={open} unmountOnExit>
        <Box id={detailsId} sx={{ pt: 2, mt: 1, borderTop: `1px solid ${C.border}` }}>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
            {order.items.map((item) => (
              <Box key={item.id} component="li" sx={{ display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                <Typography sx={{ fontFamily: FONT_BODY, color: C.ink }}>
                  <Box component="span" sx={{ fontWeight: 800 }}>{item.quantity}×</Box> {item.name}
                </Typography>
                <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.muted, whiteSpace: 'nowrap' }}>
                  {formatPrice(item.lineTotal)}
                </Typography>
              </Box>
            ))}
          </Box>

          {order.note && (
            <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.92rem', mt: 2 }}>
              <Box component="span" sx={{ fontWeight: 800, color: C.ink }}>Anmerkung:</Box> {order.note}
            </Typography>
          )}

          {order.couponCode && order.discountAmount > 0 && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.muted }}>Zwischensumme</Typography>
                <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.ink }}>{formatPrice(order.subtotal)}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.success }}>Rabatt ({order.couponCode})</Typography>
                <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.success }}>−{formatPrice(order.discountAmount)}</Typography>
              </Box>
            </Box>
          )}
        </Box>
      </Collapse>
    </Box>
  )
}

/** US12: Als Kunde möchte ich meine Kontodaten und Bestellungen einsehen können. */
export default function Account() {
  const loggedIn = getUserName() !== null
  const { account, orders, loading, error, retry } = useAccount(loggedIn ? getUserId() : null)

  return (
    <Box component="main" sx={{ bgcolor: C.bg, minHeight: '100vh', py: { xs: 6, md: 10 } }}>
      <Container maxWidth="lg" sx={{ px: { xs: 3, md: 4 } }}>
        <Typography
          component="h1"
          sx={{
            fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: { xs: '2.4rem', md: '3.4rem' },
            textTransform: 'uppercase', letterSpacing: '-0.01em', lineHeight: 1, color: C.ink, mb: 6,
          }}
        >
          Mein Konto
        </Typography>

        {!loggedIn && (
          <Box role="alert" sx={{ textAlign: 'center', py: 8 }}>
            <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, mb: 3 }}>
              Bitte melde dich an, um deine Kontodaten und Bestellungen zu sehen.
            </Typography>
            <Button component={Link} to="/login" sx={primaryLinkSx}>Anmelden</Button>
          </Box>
        )}

        {loggedIn && loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress aria-label="Konto wird geladen" sx={{ color: C.red }} />
          </Box>
        )}

        {loggedIn && !loading && error && (
          <Box role="alert" sx={{ textAlign: 'center', py: 8 }}>
            <Typography sx={{ fontFamily: FONT_BODY, color: C.error, mb: 3 }}>{error}</Typography>
            <Button onClick={retry} sx={primaryLinkSx}>Erneut versuchen</Button>
          </Box>
        )}

        {loggedIn && !loading && !error && account && (
          <>
            <Box component="section" sx={{ mb: 8 }}>
              <SectionTitle>Kontodaten</SectionTitle>
              <AccountDetails account={account} />
            </Box>

            <Box component="section">
              <SectionTitle>Meine Bestellungen</SectionTitle>
              {orders.length === 0 ? (
                <Box sx={{ bgcolor: C.surface, border: `1px solid ${C.border}`, borderRadius: '12px', p: 4, textAlign: 'center' }}>
                  <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, mb: 3 }}>
                    Du hast noch nichts bestellt.
                  </Typography>
                  <Button component={Link} to="/locations" sx={primaryLinkSx}>Zur Speisekarte</Button>
                </Box>
              ) : (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {orders.map((order) => <OrderCard key={order.id} order={order} />)}
                </Box>
              )}
            </Box>
          </>
        )}
      </Container>
    </Box>
  )
}
