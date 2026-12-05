import { Box, IconButton, Typography } from '@mui/material'
import { MinusIcon, PlusIcon } from './icons'

const C = {
  track: '#1f1f23',
  surface2: '#3f3f46',
  hover: '#52525b',
  border: 'rgba(255,255,255,0.08)',
  ink: '#f4f4f5',
  muted: '#a1a1aa',
}
const FONT_DISPLAY = "'Barlow Condensed', sans-serif"

interface QuantityStepperProps {
  value: number
  label: string // z. B. "Menge für Chicken Wrap" - für Screenreader
  onDecrease: () => void
  onIncrease: () => void
  disableDecrease?: boolean
  disableIncrease?: boolean
  size?: 'sm' | 'md'
}

/**
 * Mengenwahl als abgerundete Leiste mit zwei runden Knöpfen.
 * Auch deaktivierte Knöpfe behalten ihre Form (nur blasser), statt wie ein loser Strich auszusehen.
 */
export default function QuantityStepper({
  value, label, onDecrease, onIncrease, disableDecrease = false, disableIncrease = false, size = 'md',
}: QuantityStepperProps) {
  const dim = size === 'sm' ? 30 : 36

  const buttonSx = {
    width: dim, height: dim, color: C.ink, bgcolor: C.surface2,
    transition: 'background-color 0.15s, transform 0.1s',
    '&:hover': { bgcolor: C.hover },
    '&:active': { transform: 'scale(0.92)' },
    '&.Mui-disabled': { color: C.muted, bgcolor: C.surface2, opacity: 0.4 },
    '&.Mui-focusVisible': { outline: '2px solid #fff', outlineOffset: 2 },
  }

  return (
    <Box
      role="group"
      aria-label={label}
      sx={{
        display: 'inline-flex', alignItems: 'center', gap: 0.5, p: 0.5,
        bgcolor: C.track, border: `1px solid ${C.border}`, borderRadius: '999px',
      }}
    >
      <IconButton aria-label="Menge verringern" disabled={disableDecrease} onClick={onDecrease} sx={buttonSx}>
        <MinusIcon />
      </IconButton>
      <Typography
        aria-live="polite"
        sx={{
          fontFamily: FONT_DISPLAY, fontWeight: 800, fontSize: size === 'sm' ? '1.1rem' : '1.2rem',
          color: C.ink, minWidth: 32, textAlign: 'center', lineHeight: 1,
        }}
      >
        {value}
      </Typography>
      <IconButton aria-label="Menge erhöhen" disabled={disableIncrease} onClick={onIncrease} sx={buttonSx}>
        <PlusIcon />
      </IconButton>
    </Box>
  )
}
