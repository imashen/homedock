import { useEffect, useRef, useState, type AnimationEvent, type PointerEvent, type ReactNode } from 'react'
import type { UiStyle, WindowGeometry } from '../../types'
import { GLASS_TERMINAL_OPTICS, GLASS_WINDOW_OPTICS, notifyGlassHosts } from '../glassPresets'
import { GlassCard, followGlass } from '../liquid-glass'

interface MacWindowProps {
  title: string
  subtitle?: string
  uiStyle: UiStyle
  geometry: WindowGeometry
  isActive: boolean
  variant?: 'default' | 'terminal'
  minWidth?: number
  minHeight?: number
  onFocus: () => void
  onMove: (x: number, y: number) => void
  onResize?: (width: number, height: number) => void
  onClose: () => void
  onMinimize: () => void
  onToggleMaximize: () => void
  headerExtra?: ReactNode
  children: ReactNode
}

export function MacWindow({
  title,
  subtitle,
  uiStyle,
  geometry,
  isActive,
  variant = 'default',
  minWidth = 300,
  minHeight = 260,
  onFocus,
  onMove,
  onResize,
  onClose,
  onMinimize,
  onToggleMaximize,
  headerExtra,
  children,
}: MacWindowProps) {
  const [interacting, setInteracting] = useState(false)
  const [leaving, setLeaving] = useState<null | 'close' | 'minimize'>(null)
  const winRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (uiStyle !== 'glass' || !geometry.open || geometry.minimized) return
    const host = winRef.current?.querySelector('[data-glass-host]')
    if (!host) return
    host.dispatchEvent(new Event('glass-measure'))
    followGlass(host)
  }, [uiStyle, geometry.open, geometry.minimized, geometry.x, geometry.y, geometry.width, geometry.height, geometry.maximized])

  const dragState = useRef<{
    startX: number
    startY: number
    originX: number
    originY: number
  } | null>(null)

  const resizeState = useRef<{
    startX: number
    startY: number
    originW: number
    originH: number
  } | null>(null)

  useEffect(() => {
    if (geometry.open && !geometry.minimized) {
      setLeaving(null)
    }
  }, [geometry.open, geometry.minimized])

  if (!geometry.open || geometry.minimized) return null

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const triggerClose = () => {
    if (leaving) return
    if (prefersReducedMotion()) {
      onClose()
      return
    }
    setLeaving('close')
  }

  const triggerMinimize = () => {
    if (leaving) return
    if (prefersReducedMotion()) {
      onMinimize()
      return
    }
    setLeaving('minimize')
  }

  const handleAnimationEnd = (e: AnimationEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget || !leaving) return
    const action = leaving
    setLeaving(null)
    if (action === 'close') {
      onClose()
    } else if (action === 'minimize') {
      onMinimize()
    }
  }

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (geometry.maximized || leaving) return
    const target = e.target as HTMLElement
    if (target.closest('button') || target.closest('input') || target.closest('a')) return
    onFocus()
    setInteracting(true)
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: geometry.x,
      originY: geometry.y,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return
    const dx = e.clientX - dragState.current.startX
    const dy = e.clientY - dragState.current.startY
    const maxX = Math.max(40, window.innerWidth - 180)
    const maxY = Math.max(40, window.innerHeight - 130)
    const nextX = Math.min(maxX, Math.max(-geometry.width + 180, dragState.current.originX + dx))
    const nextY = Math.min(maxY, Math.max(36, dragState.current.originY + dy))
    onMove(nextX, nextY)
  }

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragState.current) return
    dragState.current = null
    setInteracting(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (uiStyle === 'glass') {
      requestAnimationFrame(() => notifyGlassHosts())
    }
  }

  const handleResizeDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onResize || geometry.maximized || leaving) return
    e.stopPropagation()
    onFocus()
    setInteracting(true)
    resizeState.current = {
      startX: e.clientX,
      startY: e.clientY,
      originW: geometry.width,
      originH: geometry.height,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handleResizeMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!resizeState.current || !onResize) return
    const dx = e.clientX - resizeState.current.startX
    const dy = e.clientY - resizeState.current.startY
    const maxW = Math.max(minWidth, window.innerWidth - geometry.x - 12)
    const maxH = Math.max(minHeight, window.innerHeight - geometry.y - 76)
    const nextW = Math.min(maxW, Math.max(minWidth, resizeState.current.originW + dx))
    const nextH = Math.min(maxH, Math.max(minHeight, resizeState.current.originH + dy))
    onResize(nextW, nextH)
  }

  const handleResizeUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!resizeState.current) return
    resizeState.current = null
    setInteracting(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (uiStyle === 'glass') {
      requestAnimationFrame(() => notifyGlassHosts())
    }
  }

  const style = geometry.maximized
    ? {
        left: 12,
        top: 40,
        width: 'calc(100vw - 24px)',
        height: 'calc(100vh - 116px)',
        zIndex: geometry.zIndex,
      }
    : {
        left: geometry.x,
        top: geometry.y,
        width: geometry.width,
        height: geometry.height,
        zIndex: geometry.zIndex,
      }

  const leavingClass =
    leaving === 'close'
      ? ' is-leaving-close'
      : leaving === 'minimize'
        ? ' is-leaving-minimize'
        : ''

  const innerContent = (
    <div className="mac-window-inner">
      <div
        className="mac-titlebar"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={(event) => {
          if (!(event.target as Element).closest('button, input, a')) onToggleMaximize()
        }}
      >
        <div className="traffic-lights" role="group" aria-label="窗口控制">
          <button
            type="button"
            className="traffic-dot dot-close"
            onClick={triggerClose}
            aria-label={`关闭 ${title}`}
            title="关闭"
          />
          <button
            type="button"
            className="traffic-dot dot-min"
            onClick={triggerMinimize}
            aria-label={`最小化 ${title}`}
            title="最小化"
          />
          <button
            type="button"
            className="traffic-dot dot-max"
            onClick={onToggleMaximize}
            aria-label={geometry.maximized ? '还原窗口' : '最大化窗口'}
            title={geometry.maximized ? '还原' : '最大化'}
          />
        </div>

        <div className="mac-titlebar-center">
          <span className="mac-titlebar-title">{title}</span>
          {subtitle && <span className="mac-titlebar-sub">{subtitle}</span>}
        </div>

        <div className="mac-titlebar-extra">{headerExtra}</div>
      </div>

      <div className="mac-window-body">{children}</div>

      {onResize && !geometry.maximized && (
        <div
          className="mac-resize-handle"
          onPointerDown={handleResizeDown}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeUp}
          onPointerCancel={handleResizeUp}
          aria-hidden="true"
        />
      )}
    </div>
  )

  return (
    <section
      ref={winRef}
      className={`mac-window${isActive ? ' is-focused' : ''}${
        variant === 'terminal' ? ' is-terminal-win' : ''
      }${geometry.maximized ? ' is-maximized' : ''}${
        interacting ? ' is-interacting' : ''
      }${leavingClass}`}
      style={style}
      onMouseDown={onFocus}
      onFocusCapture={onFocus}
      onAnimationEnd={handleAnimationEnd}
      aria-label={title}
    >
      {uiStyle === 'glass' ? (
        <GlassCard
          tint={variant === 'terminal' ? 0.72 : 0.54}
          blur={9}
          optics={variant === 'terminal' ? GLASS_TERMINAL_OPTICS : GLASS_WINDOW_OPTICS}
          className="mac-window-glass w-full h-full rounded-[22px]"
        >
          {innerContent}
        </GlassCard>
      ) : (
        innerContent
      )}
    </section>
  )
}
