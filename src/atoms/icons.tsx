import type { SVGProps } from 'react'

export type IconProps = SVGProps<SVGSVGElement>

function iconProps(props: IconProps): SVGProps<SVGSVGElement> {
  return {
    viewBox: '0 0 24 24',
    width: '1em',
    height: '1em',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: false,
    ...props,
  }
}

export function IconLogo(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 4v16h16" />
      <path d="M8 9h8M12 5v8" opacity="0.5" />
      <path d="M12 15l4 3 4-3" />
    </svg>
  )
}

export function IconSelect(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M6 3l12.5 7-5.5 1.2L10 18.5z" />
    </svg>
  )
}

export function IconBrush(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M13.5 5.5l5 5L9 20H4v-5z" />
      <path d="M18.5 10.5l3.5-3.5-5-5-3.5 3.5" />
      <path d="M13 6l5 5" opacity="0.5" />
    </svg>
  )
}

export function IconLine(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 19L19 5" />
      <circle cx="5" cy="19" r="1.6" />
      <circle cx="19" cy="5" r="1.6" />
    </svg>
  )
}

export function IconRect(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="4" y="6" width="16" height="12" rx="1" />
    </svg>
  )
}

export function IconEllipse(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <ellipse cx="12" cy="12" rx="8" ry="5.5" />
    </svg>
  )
}

export function IconDiamond(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M12 4l7 8-7 8-7-8z" />
    </svg>
  )
}

export function IconArrow(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 18L18 6" />
      <path d="M9 6h9v9" />
    </svg>
  )
}

export function IconText(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 6V4h14v2" />
      <path d="M12 4v16" />
      <path d="M9 20h6" />
    </svg>
  )
}

export function IconLasso(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 9c0-4 3.5-5 8-5s8 1 8 5-3.5 5-8 5c-3 0-5-.6-6-1.7" />
      <path d="M6 19a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />
    </svg>
  )
}

export function IconDimension(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 8v8M20 8v8" />
      <path d="M7 12h10" />
      <path d="M7 9.5L4 12l3 2.5M17 9.5l3 2.5-3 2.5" />
    </svg>
  )
}

export function IconPan(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M12 3v9" />
      <path d="M8 7l4-4 4 4" />
      <path d="M9 12l-3 5 2 2 3-4 2 4 2-2-3-5" />
    </svg>
  )
}

export function IconStamp(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M12 3a4 4 0 0 0-4 4c0 1.5.8 2.5 2 3.5V15h4v-4.5c1.2-1 2-2 2-3.5a4 4 0 0 0-4-4z" />
      <path d="M8 18h8M9 21h6" />
    </svg>
  )
}

export function IconUndo(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M9 5L4 10l5 5" />
      <path d="M4 10h10a6 6 0 0 1 0 12h-3" />
    </svg>
  )
}

export function IconRedo(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M15 5l5 5-5 5" />
      <path d="M20 10H10a6 6 0 0 0 0 12h3" />
    </svg>
  )
}

export function IconZoomIn(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.5-4.5M11 8v6M8 11h6" />
    </svg>
  )
}

export function IconZoomOut(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="11" cy="11" r="7" />
      <path d="M21 21l-4.5-4.5M8 11h6" />
    </svg>
  )
}

export function IconFit(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
      <rect x="8" y="8" width="8" height="8" rx="1" opacity="0.6" />
    </svg>
  )
}

export function IconReset(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M12 3a9 9 0 1 0 9 9" />
      <path d="M21 3v6h-6" />
    </svg>
  )
}

export function IconPresent(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 5l16 7-16 7z" />
      <path d="M9 10v4M13 11v2" opacity="0.6" />
    </svg>
  )
}

export function IconExport(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M12 3v12" />
      <path d="M8 11l4 4 4-4" />
      <path d="M4 17v3h16v-3" />
    </svg>
  )
}

export function IconSave(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 3h12l2 2v16H5z" />
      <path d="M8 3v6h8V3" />
      <path d="M8 21v-7h8v7" />
    </svg>
  )
}

export function IconOpen(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <path d="M4 11h16" />
    </svg>
  )
}

export function IconTheme(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5a8.5 8.5 0 0 1 0 17" />
      <path d="M12 12l-2 2" opacity="0.5" />
    </svg>
  )
}

export function IconMore(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function IconHelp(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 .9-1 1.7" />
      <circle cx="12" cy="17" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function IconClose(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

export function IconTrash(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 7h14" />
      <path d="M9 7V5h6v2M7 7l1 13h8l1-13" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  )
}

export function IconDuplicate(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="7" y="7" width="12" height="12" rx="1.5" />
      <path d="M4 15a2 2 0 0 1-1-1.7V5a2 2 0 0 1 2-2h8.3A2 2 0 0 1 15 4" />
    </svg>
  )
}

export function IconAlignLeft(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 5h16M4 12h9M4 19h12" />
    </svg>
  )
}

export function IconAlignCenterH(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 5h16M7 12h10M4 19h16" />
    </svg>
  )
}

export function IconAlignRight(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M4 5h16M11 12h9M8 19h12" />
    </svg>
  )
}

export function IconAlignTop(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 4h14M12 4v16" opacity="0.5" />
      <path d="M7 9h10M7 14h10" opacity="0.6" />
    </svg>
  )
}

export function IconAlignMiddle(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 12h14M12 4v16" opacity="0.5" />
      <path d="M8 7h8M8 17h8" opacity="0.6" />
    </svg>
  )
}

export function IconAlignBottom(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 20h14M12 4v16" opacity="0.5" />
      <path d="M7 10h10M7 15h10" opacity="0.6" />
    </svg>
  )
}

export function IconDistributeH(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 5v14M19 5v14" />
      <path d="M10 8v8M14 10v4" />
    </svg>
  )
}

export function IconDistributeV(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 5h14M5 19h14" />
      <path d="M8 10h8M10 14h4" />
    </svg>
  )
}

export function IconGrid(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="3" y="3" width="18" height="18" rx="1.5" />
      <path d="M3 9h18M3 15h18M9 3v18M15 3v18" opacity="0.6" />
    </svg>
  )
}

export function IconFrames(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="4" y="5" width="16" height="10" rx="1" />
      <path d="M8 19h8" />
    </svg>
  )
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  )
}

export function IconCopy(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="8" y="8" width="12" height="12" rx="1.5" />
      <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
    </svg>
  )
}

export function IconPaste(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <rect x="5" y="4" width="14" height="17" rx="1.5" />
      <path d="M9 4V3a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1" />
      <path d="M9 11h6M9 15h6" opacity="0.7" />
    </svg>
  )
}

export function IconSnap(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M12 3v6" />
      <circle cx="12" cy="11" r="3" />
      <path d="M12 14v3" opacity="0.6" />
      <path d="M5 6a8 8 0 0 0 14 0" />
    </svg>
  )
}

export function IconChevronLeft(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M14 6l-6 6 6 6" />
    </svg>
  )
}

export function IconChevronRight(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M10 6l6 6-6 6" />
    </svg>
  )
}

export function IconChevronUp(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M6 14l6-6 6 6" />
    </svg>
  )
}

export function IconChevronDown(props: IconProps) {
  return (
    <svg {...iconProps(props)}>
      <path d="M6 10l6 6 6-6" />
    </svg>
  )
}