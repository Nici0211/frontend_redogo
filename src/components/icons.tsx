interface IconProps {
  size?: number
}

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  'aria-hidden': true as const,
})

const stroke = {
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function CartIcon({ size = 22 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M2 3h2.4l2.2 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20 7H5.2"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="19.5" r="1.6" fill="currentColor" />
      <circle cx="17" cy="19.5" r="1.6" fill="currentColor" />
    </svg>
  )
}

export function MinusIcon({ size = 16 }: IconProps) {
  return <svg {...base(size)}><path d="M6 12h12" {...stroke} /></svg>
}

export function PlusIcon({ size = 16 }: IconProps) {
  return <svg {...base(size)}><path d="M12 6v12M6 12h12" {...stroke} /></svg>
}

export function CloseIcon({ size = 20 }: IconProps) {
  return <svg {...base(size)}><path d="M6 6l12 12M18 6L6 18" {...stroke} /></svg>
}

export function TrashIcon({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M4 7h16M9 7V4.5h6V7M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12M10 11v6M14 11v6"
        {...stroke} strokeWidth={1.7} />
    </svg>
  )
}

export function ArrowLeftIcon({ size = 20 }: IconProps) {
  return <svg {...base(size)}><path d="M19 12H5M11 6l-6 6 6 6" {...stroke} /></svg>
}

export function ArrowRightIcon({ size = 20 }: IconProps) {
  return <svg {...base(size)}><path d="M5 12h14M13 6l6 6-6 6" {...stroke} /></svg>
}

export function CheckCircleIcon({ size = 56 }: IconProps) {
  return (
    <svg {...base(size)}>
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7.5 12.5l3 3 6-6.5" {...stroke} strokeWidth={1.9} />
    </svg>
  )
}
