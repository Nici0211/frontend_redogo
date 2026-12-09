import { useState } from 'react'
import { Box, Button, CircularProgress, Typography } from '@mui/material'
import { useCart } from '../services/cartService'
import { formatPrice } from '../services/menuService'
import { ArrowRightIcon } from '../components/icons'

const C = {
  bg: '#18181b',
  surface: '#27272a',
  surface2: '#3f3f46',
  border: 'rgba(255,255,255,0.08)',
  ink: '#f4f4f5',
  muted: '#a1a1aa',
  red: '#e8000d',
  success: '#4ade80',
}
const FONT_DISPLAY = "'Barlow Condensed', sans-serif"
const FONT_BODY = "'Nunito', sans-serif"

interface DeliveryService {
  id: string
  name: string
  description: string
  color: string
  bgColor: string
  borderColor: string
  logo: string
  deliveryFee: number
  serviceFee: number
  minOrder: number
  etaMin: number
  etaMax: number
}

const DELIVERY_SERVICES: DeliveryService[] = [
  {
    id: 'lieferando',
    name: 'Lieferando',
    description: 'Österreichs größter Lieferdienst',
    color: '#FF8000',
    bgColor: 'rgba(255,128,0,0.10)',
    borderColor: 'rgba(255,128,0,0.35)',
    logo: '🛵',
    deliveryFee: 2.99,
    serviceFee: 0.50,
    minOrder: 10.00,
    etaMin: 25,
    etaMax: 40,
  },
  {
    id: 'wolt',
    name: 'Wolt',
    description: 'Schnelle Lieferung in deiner Stadt',
    color: '#009DE0',
    bgColor: 'rgba(0,157,224,0.10)',
    borderColor: 'rgba(0,157,224,0.35)',
    logo: '🚴',
    deliveryFee: 1.99,
    serviceFee: 0.30,
    minOrder: 8.00,
    etaMin: 20,
    etaMax: 35,
  },
  {
    id: 'foodora',
    name: 'foodora',
    description: 'Dein lokaler Lieferpartner',
    color: '#D70F64',
    bgColor: 'rgba(215,15,100,0.10)',
    borderColor: 'rgba(215,15,100,0.35)',
    logo: '🏍️',
    deliveryFee: 3.49,
    serviceFee: 0.75,
    minOrder: 12.00,
    etaMin: 30,
    etaMax: 50,
  },
]

export default function Pickup() {
  const { cart } = useCart()
  const [selected, setSelected] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)
  const [result, setResult] = useState<DeliveryService | null>(null)

  const items = cart?.items ?? []
  const total = cart?.totalPrice ?? 0
  const hasItems = items.length > 0

  function selectService(service: DeliveryService) {
    setResult(null)
    setSelected(service.id)
    setSearching(true)
    setTimeout(() => {
      setSearching(false)
      setResult(service)
    }, 1400)
  }

  const grandTotal = result ? total + result.deliveryFee + result.serviceFee : 0
  const meetsMinOrder = result ? total >= result.minOrder : false

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: C.bg, px: 2, pt: { xs: 5, md: 8 }, pb: 8 }}>
      <Box sx={{ maxWidth: 900, mx: 'auto', display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 4, alignItems: 'flex-start' }}>

        {/* Linke Spalte: Bestellliste */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="h1"
            sx={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: { xs: '2.5rem', md: '3.2rem' }, textTransform: 'uppercase', color: C.ink, lineHeight: 1, mb: 0.5 }}
          >
            Abholen
          </Typography>
          <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.95rem', mb: 3 }}>
            Wähle einen Abholservice für deine Bestellung.
          </Typography>

          {/* Cart Items */}
          <Box
            sx={{ bgcolor: C.surface, border: `1px solid ${C.border}`, borderRadius: '14px', overflow: 'hidden', mb: 2 }}
          >
            <Box sx={{ px: 2.5, py: 1.5, borderBottom: `1px solid ${C.border}` }}>
              <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.1rem', textTransform: 'uppercase', color: C.muted, letterSpacing: '0.08em' }}>
                Deine Bestellung
              </Typography>
            </Box>

            {!hasItems ? (
              <Box sx={{ px: 2.5, py: 3, textAlign: 'center' }}>
                <Typography sx={{ fontFamily: FONT_BODY, color: C.muted }}>
                  Dein Warenkorb ist leer.
                </Typography>
              </Box>
            ) : (
              <>
                <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                  {items.map((item, index) => (
                    <Box
                      key={item.id}
                      component="li"
                      sx={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        px: 2.5, py: 1.5,
                        borderTop: index === 0 ? 'none' : `1px solid ${C.border}`,
                      }}
                    >
                      <Box>
                        <Typography sx={{ fontFamily: FONT_BODY, color: C.ink, fontWeight: 700 }}>
                          <Box component="span" sx={{ color: C.red, fontWeight: 800 }}>{item.quantity}×</Box> {item.name}
                        </Typography>
                        <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.82rem' }}>
                          {formatPrice(item.unitPrice)} pro Stück
                        </Typography>
                      </Box>
                      <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.1rem', color: C.ink, whiteSpace: 'nowrap' }}>
                        {formatPrice(item.lineTotal)}
                      </Typography>
                    </Box>
                  ))}
                </Box>

                <Box sx={{ px: 2.5, py: 2, borderTop: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 800, color: C.ink }}>Warenwert</Typography>
                  <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: '1.6rem', color: C.red }}>{formatPrice(total)}</Typography>
                </Box>
              </>
            )}
          </Box>
        </Box>

        {/* Rechte Spalte: Services + Ergebnis */}
        <Box sx={{ width: { xs: '100%', md: 340 }, flexShrink: 0 }}>
          <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1.1rem', textTransform: 'uppercase', color: C.muted, letterSpacing: '0.08em', mb: 2 }}>
            Abholservice wählen
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {DELIVERY_SERVICES.map((service) => {
              const isSelected = selected === service.id
              return (
                <Box
                  key={service.id}
                  onClick={() => hasItems && selectService(service)}
                  sx={{
                    display: 'flex', alignItems: 'center', gap: 2,
                    bgcolor: isSelected ? service.bgColor : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${isSelected ? service.color : C.border}`,
                    borderRadius: '14px', p: 2,
                    cursor: hasItems ? 'pointer' : 'not-allowed',
                    opacity: hasItems ? 1 : 0.5,
                    transition: 'all 0.15s',
                    '&:hover': hasItems ? {
                      bgcolor: service.bgColor,
                      borderColor: service.color,
                      transform: 'translateY(-2px)',
                    } : {},
                  }}
                >
                  <Box
                    sx={{
                      width: 48, height: 48, borderRadius: '12px',
                      bgcolor: service.bgColor, border: `1px solid ${service.borderColor}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1.5rem', flexShrink: 0,
                    }}
                  >
                    {service.logo}
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: '1.2rem', textTransform: 'uppercase', color: service.color, lineHeight: 1 }}>
                      {service.name}
                    </Typography>
                    <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.82rem', mt: 0.3 }}>
                      {service.description}
                    </Typography>
                  </Box>
                  <Box sx={{ color: isSelected ? service.color : C.muted, display: 'flex', flexShrink: 0 }}>
                    <ArrowRightIcon />
                  </Box>
                </Box>
              )
            })}
          </Box>

          {/* Verfügbarkeitsergebnis */}
          {(searching || result) && (
            <Box
              sx={{
                mt: 3, bgcolor: C.surface, border: `1px solid ${C.border}`,
                borderRadius: '14px', overflow: 'hidden',
              }}
            >
              {searching ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, px: 2.5, py: 3 }}>
                  <CircularProgress size={20} sx={{ color: C.muted }} />
                  <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.9rem' }}>
                    Verfügbarkeit wird geprüft…
                  </Typography>
                </Box>
              ) : result && (
                <>
                  <Box sx={{ px: 2.5, py: 1.5, bgcolor: result.bgColor, borderBottom: `1px solid ${C.border}` }}>
                    <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: '1rem', textTransform: 'uppercase', color: result.color, letterSpacing: '0.06em' }}>
                      {result.name} — Verfügbar ✓
                    </Typography>
                  </Box>

                  <Box sx={{ px: 2.5, py: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                    {/* ETA */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.88rem' }}>Lieferzeit</Typography>
                      <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.ink, fontSize: '0.88rem' }}>
                        {result.etaMin}–{result.etaMax} Min
                      </Typography>
                    </Box>

                    {/* Mindestbestellwert */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.88rem' }}>Mindestbestellwert</Typography>
                      <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: meetsMinOrder ? C.success : C.red, fontSize: '0.88rem' }}>
                        {formatPrice(result.minOrder)}
                        {!meetsMinOrder && ' ✗'}
                      </Typography>
                    </Box>

                    {/* Liefergebühr */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.88rem' }}>Liefergebühr</Typography>
                      <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.ink, fontSize: '0.88rem' }}>
                        {formatPrice(result.deliveryFee)}
                      </Typography>
                    </Box>

                    {/* Servicegebühr */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.88rem' }}>Servicegebühr</Typography>
                      <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 700, color: C.ink, fontSize: '0.88rem' }}>
                        {formatPrice(result.serviceFee)}
                      </Typography>
                    </Box>

                    <Box sx={{ borderTop: `1px solid ${C.border}`, pt: 1.5, mt: 0.5, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <Typography sx={{ fontFamily: FONT_BODY, fontWeight: 800, color: C.ink }}>Gesamt</Typography>
                      <Typography sx={{ fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: '1.6rem', color: result.color }}>
                        {formatPrice(grandTotal)}
                      </Typography>
                    </Box>
                  </Box>

                  {!meetsMinOrder && (
                    <Box sx={{ px: 2.5, pb: 2 }}>
                      <Typography sx={{ fontFamily: FONT_BODY, color: C.red, fontSize: '0.82rem' }}>
                        Mindestbestellwert von {formatPrice(result.minOrder)} nicht erreicht.
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ px: 2, pb: 2 }}>
                    <Button
                      fullWidth
                      disabled={!meetsMinOrder}
                      sx={{
                        bgcolor: result.color, color: '#fff',
                        fontFamily: FONT_DISPLAY, fontWeight: 900, fontSize: '1.1rem',
                        textTransform: 'uppercase', letterSpacing: '0.05em',
                        minHeight: 48, borderRadius: '10px',
                        '&:hover': { filter: 'brightness(0.88)', bgcolor: result.color },
                        '&.Mui-disabled': { bgcolor: C.surface2, color: C.muted },
                      }}
                    >
                      Über {result.name} bestellen
                    </Button>
                  </Box>
                </>
              )}
            </Box>
          )}

          {!hasItems && (
            <Box sx={{ mt: 3, p: 2, bgcolor: 'rgba(255,255,255,0.03)', border: `1px solid ${C.border}`, borderRadius: '12px' }}>
              <Typography sx={{ fontFamily: FONT_BODY, color: C.muted, fontSize: '0.85rem', textAlign: 'center' }}>
                Füge zuerst Artikel aus der Speisekarte hinzu.
              </Typography>
            </Box>
          )}
        </Box>
      </Box>
    </Box>
  )
}
