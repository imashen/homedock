import { useCallback, useEffect, useRef, type PointerEvent } from 'react'
import type { SiteMeta, UiStyle, WindowGeometry, WindowId } from '../../types'
import { GLASS_DOCK_PROPS } from '../glassPresets'
import { IndexIcon } from '../IndexIcon'
import { GlassLayer } from '../liquid-glass'
import { ServiceIcon } from '../ServiceIcon'

interface DockProps {
  uiStyle: UiStyle
  windows: Record<WindowId, WindowGeometry>
  pinnedSites: SiteMeta[]
  onToggleWindow: (id: WindowId) => void
  onOpenPalette: () => void
}

const MAGNIFY_RADIUS = 132
const MAX_LIFT_PX = 7
const MAX_SCALE_DELTA = 0.24
const DAMPING_SPEED = 22

export function Dock({
  uiStyle,
  windows,
  pinnedSites,
  onToggleWindow,
  onOpenPalette,
}: DockProps) {
  const dockRef = useRef<HTMLDivElement>(null)
  const slotRefs = useRef<(HTMLDivElement | null)[]>([])
  const itemRefs = useRef<(HTMLElement | null)[]>([])

  const dockLeftRef = useRef(0)
  const centersRef = useRef<number[]>([])
  const weightsRef = useRef<number[]>([])
  const mouseXRef = useRef<number | null>(null)
  const rafIdRef = useRef<number | null>(null)
  const lastTimeRef = useRef(0)

  const totalCount = 4 + pinnedSites.length

  const measureSlots = useCallback(() => {
    const dockEl = dockRef.current
    if (!dockEl) return
    dockLeftRef.current = dockEl.getBoundingClientRect().left
    const centers: number[] = []
    for (let i = 0; i < totalCount; i++) {
      const slot = slotRefs.current[i]
      if (slot) {
        centers.push(slot.offsetLeft + slot.offsetWidth / 2)
      }
    }
    centersRef.current = centers
    if (weightsRef.current.length !== centers.length) {
      weightsRef.current = new Array(centers.length).fill(0)
    }
  }, [totalCount])

  useEffect(() => {
    centersRef.current = []
    weightsRef.current = new Array(totalCount).fill(0)
    for (let i = 0; i < itemRefs.current.length; i++) {
      const item = itemRefs.current[i]
      if (item) item.style.transform = ''
    }
  }, [totalCount])

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current)
        rafIdRef.current = null
      }
    }
  }, [])

  const startLoop = useCallback(() => {
    if (rafIdRef.current !== null) return

    const tick = (now: number) => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        for (let i = 0; i < weightsRef.current.length; i++) {
          weightsRef.current[i] = 0
          const item = itemRefs.current[i]
          if (item) item.style.transform = ''
        }
        rafIdRef.current = null
        lastTimeRef.current = 0
        return
      }

      const dtSec = lastTimeRef.current
        ? Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000))
        : 1 / 60
      lastTimeRef.current = now
      const alpha = 1 - Math.exp(-dtSec * DAMPING_SPEED)

      const mouseX = mouseXRef.current
      const centers = centersRef.current
      const weights = weightsRef.current
      let anyActive = false

      for (let i = 0; i < centers.length; i++) {
        let target = 0
        if (mouseX !== null) {
          const d = Math.abs(mouseX - centers[i])
          if (d < MAGNIFY_RADIUS) {
            target = 0.5 * (1 + Math.cos((Math.PI * d) / MAGNIFY_RADIUS))
          }
        }

        const cur = weights[i] ?? 0
        let next = cur + (target - cur) * alpha
        const item = itemRefs.current[i]

        if (next < 0.001 && target === 0) {
          next = 0
          if (item && item.style.transform) item.style.transform = ''
        } else {
          anyActive = true
          if (item) {
            const lift = (-MAX_LIFT_PX * next).toFixed(2)
            const scale = (1 + MAX_SCALE_DELTA * next).toFixed(4)
            item.style.transform = `translate3d(0, ${lift}px, 0) scale(${scale})`
          }
        }
        weights[i] = next
      }

      if (mouseX === null && !anyActive) {
        rafIdRef.current = null
        lastTimeRef.current = 0
        return
      }

      rafIdRef.current = requestAnimationFrame(tick)
    }

    rafIdRef.current = requestAnimationFrame(tick)
  }, [])

  const handlePointerEnter = (e: PointerEvent<HTMLDivElement>) => {
    measureSlots()
    mouseXRef.current = e.clientX - dockLeftRef.current
    startLoop()
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (centersRef.current.length === 0) {
      measureSlots()
    }
    mouseXRef.current = e.clientX - dockLeftRef.current
    startLoop()
  }

  const handlePointerLeave = () => {
    mouseXRef.current = null
    startLoop()
  }

  return (
    <nav className="mac-dock-wrap" aria-label="程序坞">
      <div
        ref={dockRef}
        data-glass-host={uiStyle === 'glass' ? '' : undefined}
        className="mac-dock"
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {uiStyle === 'glass' && <GlassLayer {...GLASS_DOCK_PROPS} />}
        <div
          ref={(el) => {
            slotRefs.current[0] = el
          }}
          className="dock-slot"
          data-label="服务中枢"
        >
          <button
            ref={(el) => {
              itemRefs.current[0] = el
            }}
            type="button"
            className={`dock-item${
              windows.finder.open && !windows.finder.minimized ? ' is-open' : ''
            }`}
            onClick={() => onToggleWindow('finder')}
            aria-label="服务中枢"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
              <path d="M9.5 4.5v15" />
              <path d="M13.5 9.5h3.5M13.5 13.5h3.5" />
            </svg>
          </button>
          {windows.finder.open && <span className="dock-dot" />}
        </div>

        <div
          ref={(el) => {
            slotRefs.current[1] = el
          }}
          className="dock-slot"
          data-label="终端台"
        >
          <button
            ref={(el) => {
              itemRefs.current[1] = el
            }}
            type="button"
            className={`dock-item dock-item-dark${
              windows.terminal.open && !windows.terminal.minimized ? ' is-open' : ''
            }`}
            onClick={() => onToggleWindow('terminal')}
            aria-label="终端台"
          >
            <svg width="100%" height="100%" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <path
                d="M9.5 10.8 L16.6 15.1 L9.5 19.4"
                stroke="#FFFFFF"
                strokeWidth="2.65"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line
                x1="18.2"
                y1="21.4"
                x2="26.2"
                y2="21.4"
                stroke="#8E8E93"
                strokeWidth="2.65"
                strokeLinecap="round"
              />
            </svg>
          </button>
          {windows.terminal.open && <span className="dock-dot" />}
        </div>

        <div
          ref={(el) => {
            slotRefs.current[2] = el
          }}
          className="dock-slot"
          data-label="连通雷达"
        >
          <button
            ref={(el) => {
              itemRefs.current[2] = el
            }}
            type="button"
            className={`dock-item${
              windows.radar.open && !windows.radar.minimized ? ' is-open' : ''
            }`}
            onClick={() => onToggleWindow('radar')}
            aria-label="连通雷达"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" />
              <circle cx="12" cy="12" r="4.2" />
              <path d="M12 12 17.5 6.5" />
              <circle cx="12" cy="12" r="1" fill="currentColor" />
            </svg>
          </button>
          {windows.radar.open && <span className="dock-dot" />}
        </div>

        <div
          ref={(el) => {
            slotRefs.current[3] = el
          }}
          className="dock-slot"
          data-label="服务索引 ⌘K"
        >
          <button
            ref={(el) => {
              itemRefs.current[3] = el
            }}
            type="button"
            className="dock-item"
            onClick={onOpenPalette}
            aria-label="服务索引"
          >
            <IndexIcon size={19} />
          </button>
        </div>

        {pinnedSites.length > 0 && (
          <>
            <span className="dock-divider" aria-hidden="true" />
            {pinnedSites.map((site, idx) => {
              const slotIdx = 4 + idx
              return (
                <div
                  key={site.id}
                  ref={(el) => {
                    slotRefs.current[slotIdx] = el
                  }}
                  className="dock-slot"
                  data-label={site.name}
                >
                  <a
                    ref={(el) => {
                      itemRefs.current[slotIdx] = el
                    }}
                    className="dock-item"
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={site.name}
                  >
                    <ServiceIcon site={site} size={19} />
                  </a>
                </div>
              )
            })}
          </>
        )}
      </div>
    </nav>
  )
}
