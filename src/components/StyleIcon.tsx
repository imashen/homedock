import type { UiStyle } from '../types'

interface StyleIconProps {
  uiStyle: UiStyle
  size?: number
}

export function StyleIcon({ uiStyle, size = 13 }: StyleIconProps) {
  if (uiStyle === 'glass') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 2.8c3.6 4.4 6.5 8 6.5 11.4a6.5 6.5 0 1 1-13 0c0-3.4 2.9-7 6.5-11.4z" />
      </svg>
    )
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 2.5H6.5A2 2 0 0 0 4.5 4.5v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8L14 2.5z" />
      <polyline points="14 2.5 14 8 19.5 8" />
      <line x1="8.5" y1="13" x2="15.5" y2="13" />
      <line x1="8.5" y1="16.5" x2="13" y2="16.5" />
    </svg>
  )
}
