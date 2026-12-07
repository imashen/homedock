import type { SiteMeta } from '../types'

interface ServiceIconProps {
  site: SiteMeta
  size?: number
}

/**
 * 统一 1.6px 线性几何图标映射：
 * 优先按配置里的语义化 icon key（router, wifi, layers, ...）渲染建筑感 SVG；
 * 若填写了自定义 emoji 或非 ASCII 字符则优雅呈现；其余情况自动回退至终端或链接图标。
 */
export function ServiceIcon({ site, size = 18 }: ServiceIconProps) {
  const key = site.icon.trim().toLowerCase()
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }

  switch (key) {
    case 'router':
      return (
        <svg {...props}>
          <rect x="3" y="13" width="18" height="7" rx="2" />
          <path d="M7 13V8M12 13V5M17 13V9" />
          <circle cx="7" cy="16.5" r="0.8" fill="currentColor" />
          <circle cx="11" cy="16.5" r="0.8" fill="currentColor" />
          <path d="M15 16.5h3" />
        </svg>
      )
    case 'wifi':
      return (
        <svg {...props}>
          <path d="M4.9 10.5a10 10 0 0 1 14.2 0" />
          <path d="M8.1 13.7a5.5 5.5 0 0 1 7.8 0" />
          <circle cx="12" cy="17.5" r="1.4" />
        </svg>
      )
    case 'layers':
      return (
        <svg {...props}>
          <path d="M12 3 4 7.5 12 12l8-4.5L12 3z" />
          <path d="M4 12l8 4.5 8-4.5" />
          <path d="M4 16.5 12 21l8-4.5" />
        </svg>
      )
    case 'storage':
      return (
        <svg {...props}>
          <rect x="4" y="4" width="16" height="6.5" rx="1.8" />
          <rect x="4" y="13.5" width="16" height="6.5" rx="1.8" />
          <circle cx="8" cy="7.25" r="0.9" fill="currentColor" />
          <circle cx="8" cy="16.75" r="0.9" fill="currentColor" />
          <path d="M13 7.25h4M13 16.75h4" />
        </svg>
      )
    case 'panel':
      return (
        <svg {...props}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
          <path d="M13.5 17h7M17 13.5v7" />
        </svg>
      )
    case 'sync':
      return (
        <svg {...props}>
          <path d="M20 11a8 8 0 0 0-14.6-4.4" />
          <path d="M4 4v3.5h3.5" />
          <path d="M4 13a8 8 0 0 0 14.6 4.4" />
          <path d="M20 20v-3.5h-3.5" />
        </svg>
      )
    case 'backup':
      return (
        <svg {...props}>
          <path d="M5 12a7 7 0 1 1 2 4.9" />
          <path d="M5 17v-5h5" />
          <path d="M12 8.5v4l2.5 1.5" />
        </svg>
      )
    case 'shield':
      return (
        <svg {...props}>
          <path d="M12 3.2 5 6.3v5.4c0 4.5 3 8.4 7 9.5 4-1.1 7-5 7-9.5V6.3L12 3.2z" />
          <path d="m9.2 12 2 2 3.8-4" />
        </svg>
      )
    case 'globe':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.8 12h16.4" />
          <path d="M12 3.5a12.5 12.5 0 0 1 0 17 12.5 12.5 0 0 1 0-17z" />
        </svg>
      )
    case 'docker':
      return (
        <svg {...props}>
          <path d="M4 13.5h16l-1.3 4.3a2 2 0 0 1-1.9 1.4H7.2a2 2 0 0 1-1.9-1.4L4 13.5z" />
          <rect x="6" y="9" width="3.2" height="3.2" rx="0.5" />
          <rect x="10.4" y="9" width="3.2" height="3.2" rx="0.5" />
          <rect x="14.8" y="9" width="3.2" height="3.2" rx="0.5" />
          <rect x="10.4" y="4.8" width="3.2" height="3.2" rx="0.5" />
        </svg>
      )
    case 'bolt':
      return (
        <svg {...props}>
          <path d="M13.5 2.8 5.5 13h6l-1 8.2 8-10.2h-6l1-8.2z" />
        </svg>
      )
    case 'vpn':
      return (
        <svg {...props}>
          <path d="M12 3.5v17" />
          <path d="M6.5 7.5C6.5 5 17.5 5 17.5 7.5v9c0 2.5-11 2.5-11 0v-9z" />
          <circle cx="12" cy="12" r="1.8" />
        </svg>
      )
    case 'radar':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 12 17.5 6.5" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
        </svg>
      )
    case 'desktop':
      return (
        <svg {...props}>
          <rect x="3.5" y="4" width="17" height="12" rx="2" />
          <path d="M9 20h6M12 16v4" />
          <path d="M12 6.5v7M7 10h10" />
        </svg>
      )
    case 'terminal':
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
          <path d="m7.2 8.6 3.2 2.2-3.2 2.2" />
          <path d="M11.8 14h4.2" strokeOpacity="0.55" />
        </svg>
      )
    case 'pen':
      return (
        <svg {...props}>
          <path d="M18.5 4.5c-4.5.5-8.5 3.5-10.5 7.5l-1.5 5.5 5.5-1.5c4-2 7-6 7.5-10.5z" />
          <path d="M7 17 13.5 10.5" />
        </svg>
      )
    case 'note':
      return (
        <svg {...props}>
          <path d="M6 4h9l4 4v11.5a1.5 1.5 0 0 1-1.5 1.5h-11.5A1.5 1.5 0 0 1 4.5 19.5V5.5A1.5 1.5 0 0 1 6 4z" />
          <path d="M14.5 4v4.5H19" />
          <path d="M8 12h8M8 15.5h5" />
        </svg>
      )
    case 'ledger':
      return (
        <svg {...props}>
          <rect x="5" y="4" width="14" height="16" rx="2" />
          <path d="M9 9h6M9 13h6M9 16.5h3.5" />
        </svg>
      )
    case 'photo':
      return (
        <svg {...props}>
          <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
          <circle cx="9" cy="10" r="1.5" />
          <path d="m20.5 16-4.5-4.5L9.5 18" />
        </svg>
      )
    case 'music':
      return (
        <svg {...props}>
          <path d="M9 17.5V6l10-2v11.5" />
          <circle cx="6.5" cy="17.5" r="2.5" />
          <circle cx="16.5" cy="15.5" r="2.5" />
        </svg>
      )
    case 'vault':
      return (
        <svg {...props}>
          <rect x="4.5" y="10.5" width="15" height="9.5" rx="2" />
          <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
          <circle cx="12" cy="15.2" r="1.2" fill="currentColor" />
        </svg>
      )
    case 'cinema':
      return (
        <svg {...props}>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
          <polygon points="10,9 16,12 10,15" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'pulse':
      return (
        <svg {...props}>
          <path d="M3 12h4l2.5-6 4 12 2.5-6h5" />
        </svg>
      )
    case 'school':
      return (
        <svg {...props}>
          <path d="M3 9.5 12 5l9 4.5-9 4.5-9-4.5z" />
          <path d="M6.5 11.5V16c0 1.8 2.5 3 5.5 3s5.5-1.2 5.5-3v-4.5" />
        </svg>
      )
    case 'api':
      return (
        <svg {...props}>
          <circle cx="6" cy="12" r="2.2" />
          <circle cx="18" cy="7" r="2.2" />
          <circle cx="18" cy="17" r="2.2" />
          <path d="M8 11.2 15.9 7.8M8 12.8l7.9 3.4" />
        </svg>
      )
    default:
      break
  }

  // 若用户在 YAML 中写了自定义 emoji 或非 ASCII 符号，则直接显示
  if (site.icon && /[^\x00-\x7F]/.test(site.icon)) {
    return (
      <span
        style={{ fontSize: size * 0.92, lineHeight: 1, display: 'inline-flex', alignItems: 'center' }}
        aria-hidden="true"
      >
        {site.icon}
      </span>
    )
  }

  if (site.type === 'info') {
    return (
      <svg {...props}>
        <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
        <path d="m7.2 8.6 3.2 2.2-3.2 2.2" />
        <path d="M11.8 14h4.2" strokeOpacity="0.55" />
      </svg>
    )
  }

  return (
    <svg {...props}>
      <path d="M10 14a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7L11.3 7" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.5-1.5" />
    </svg>
  )
}
