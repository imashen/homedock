import { useId, useMemo } from 'react'
import type { FilterMode, SiteMeta } from '../../types'
import { ServiceIcon } from '../ServiceIcon'

interface DesktopIconsProps {
  sites: SiteMeta[]
  mode: FilterMode
  activeFolder: string | null
  onOpenFolder: (category: string) => void
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0')
}

function MacFolderGlyph({ site }: { site: SiteMeta }) {
  const uid = useId().replace(/:/g, '')
  const frontGradId = `folder-front-${uid}`

  return (
    <>
      <svg
        className="desktop-folder-svg"
        width="56"
        height="46"
        viewBox="0 0 64 52"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={frontGradId} x1="32" y1="13.5" x2="32" y2="49" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--folder-front-top)" />
            <stop offset="100%" stopColor="var(--folder-front-bottom)" />
          </linearGradient>
        </defs>

        {/* Back plate & curved macOS folder shoulder tab */}
        <path
          className="desktop-folder-svg-back"
          d="M 3 11 C 3 6.8 6 4 10 4 L 21 4 C 23.6 4 25.5 5 27 6.8 C 28.2 8.2 29.8 9 32 9 L 54 9 C 58 9 61 12 61 16 L 61 42 C 61 46 58 49 54 49 L 10 49 C 6 49 3 46 3 42 Z"
          fill="var(--folder-back)"
          stroke="var(--folder-stroke)"
          strokeWidth="1"
        />

        {/* Crisp white inner paper sheet strip peeking above front flap */}
        <rect
          className="desktop-folder-svg-paper"
          x="6"
          y="11"
          width="52"
          height="12"
          rx="3"
          fill="var(--folder-paper)"
        />

        {/* Front folder flap */}
        <path
          className="desktop-folder-svg-front"
          d="M 3 20 C 3 16.2 6 13.5 10 13.5 L 54 13.5 C 58 13.5 61 16.2 61 20 L 61 42 C 61 46 58 49 54 49 L 10 49 C 6 49 3 46 3 42 Z"
          fill={`url(#${frontGradId})`}
          stroke="var(--folder-stroke)"
          strokeWidth="1"
        />

        {/* Specular top rim highlight */}
        <path
          className="desktop-folder-svg-highlight"
          d="M 5.5 17.5 C 6.6 15.1 8.4 14.3 10.5 14.3 L 53.5 14.3 C 55.6 14.3 57.4 15.1 58.5 17.5"
          stroke="var(--folder-highlight)"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
      </svg>

      <span className="desktop-folder-emblem" aria-hidden="true">
        <ServiceIcon site={site} size={16} />
      </span>
    </>
  )
}

export function DesktopIcons({
  sites,
  mode,
  activeFolder,
  onOpenFolder,
}: DesktopIconsProps) {
  const categories = useMemo(() => {
    const map = new Map<string, { count: number; representative: SiteMeta }>()
    for (const s of sites) {
      if (mode === 'internal' && s.scope !== 'internal' && s.scope !== 'both') continue
      if (mode === 'external' && s.scope !== 'external' && s.scope !== 'both') continue
      const existing = map.get(s.category)
      if (existing) {
        existing.count += 1
      } else {
        map.set(s.category, { count: 1, representative: s })
      }
    }
    return Array.from(map.entries()).map(([name, info]) => ({
      name,
      count: info.count,
      representative: info.representative,
    }))
  }, [sites, mode])

  return (
    <section className="desktop-icons" aria-label="桌面项目">
      {categories.map((cat) => {
        const isSelected = activeFolder === cat.name
        return (
          <button
            key={cat.name}
            type="button"
            className={`desktop-icon-tile desktop-folder-tile${isSelected ? ' is-selected' : ''}`}
            onClick={() => onOpenFolder(cat.name)}
            title={`打开 ${cat.name} 目录 (${cat.count} 项服务)`}
          >
            <span className="desktop-icon-box" aria-hidden="true">
              <span className="desktop-folder-wrap">
                <MacFolderGlyph site={cat.representative} />
                <span className="desktop-folder-badge">{padTwo(cat.count)}</span>
              </span>
            </span>
            <span className="desktop-icon-label">{cat.name}</span>
          </button>
        )
      })}
    </section>
  )
}
