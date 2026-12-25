import { useCallback, useEffect, useMemo, useState } from 'react'
import { useReachability } from '../../hooks/useReachability'
import type { DashboardMeta, FilterMode, SidebarFilter, SiteMeta, UiStyle, WindowGeometry, WindowId } from '../../types'
import { notifyGlassHosts } from '../glassPresets'
import { DesktopIcons } from './DesktopIcons'
import { Dock } from './Dock'
import { FinderWindow } from './FinderWindow'
import { MacWindow } from './MacWindow'
import { MenuBar } from './MenuBar'
import { RadarWindow } from './RadarWindow'
import { TerminalWindow } from './TerminalWindow'

interface DesktopOSProps {
  meta: DashboardMeta
  sites: SiteMeta[]
  recentSites: SiteMeta[]
  favoriteIds: string[]
  onToggleFavorite: (id: string) => void
  loading: boolean
  reloading: boolean
  error: string | null
  mode: FilterMode
  onModeChange: (m: FilterMode) => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  uiStyle: UiStyle
  onToggleUiStyle: () => void
  onReload: () => void
  onCopy: (text: string, label: string) => void
  onOpenPalette: () => void
}

const WINDOW_IDS: WindowId[] = ['finder', 'radar', 'terminal']

function buildInitialLayout(): Record<WindowId, WindowGeometry> {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900
  const wide = vw >= 1220

  const radarW = 376
  const finderW = wide ? Math.min(840, vw - 120) : Math.min(880, vw - 48)
  const finderH = Math.min(620, Math.max(1, vh - 148))
  const finderX = Math.max(24, Math.round((vw - finderW) / 2))
  const finderY = Math.max(46, Math.round((vh - 76 - finderH) / 2) + 14)

  const radarX = 28
  const radarY = Math.min(122, Math.max(46, vh - 420))
  const radarH = Math.min(540, Math.max(1, vh - radarY - 96))

  const terminalX = Math.max(48, finderX + 70)
  const terminalY = Math.min(finderY + 54, Math.max(46, vh - 340))

  return {
    finder: {
      x: finderX,
      y: finderY,
      width: finderW,
      height: finderH,
      zIndex: 20,
      open: false,
      minimized: false,
      maximized: false,
    },
    radar: {
      x: radarX,
      y: radarY,
      width: radarW,
      height: radarH,
      zIndex: 18,
      open: false,
      minimized: false,
      maximized: false,
    },
    terminal: {
      x: terminalX,
      y: terminalY,
      width: Math.min(640, vw - terminalX - 16),
      height: Math.min(440, Math.max(1, vh - terminalY - 76)),
      zIndex: 19,
      open: false,
      minimized: false,
      maximized: false,
    },
  }
}

function raiseWindow(windows: Record<WindowId, WindowGeometry>, id: WindowId) {
  const next = { ...windows }
  const current = windows[id]
  let topZ = current.zIndex

  for (const otherId of WINDOW_IDS) {
    const other = windows[otherId]
    if (other.zIndex > current.zIndex) {
      next[otherId] = { ...other, zIndex: other.zIndex - 1 }
      topZ = Math.max(topZ, other.zIndex)
    }
  }

  if (topZ === current.zIndex && current.open && !current.minimized) return windows
  next[id] = { ...current, zIndex: topZ, open: true, minimized: false }
  return next
}

export function DesktopOS({
  meta,
  sites,
  recentSites,
  favoriteIds,
  onToggleFavorite,
  loading,
  reloading,
  error,
  mode,
  onModeChange,
  theme,
  onToggleTheme,
  uiStyle,
  onToggleUiStyle,
  onReload,
  onCopy,
  onOpenPalette,
}: DesktopOSProps) {
  const [windows, setWindows] = useState<Record<WindowId, WindowGeometry>>(buildInitialLayout)
  const activeId = WINDOW_IDS.reduce<WindowId | null>((active, id) => {
    const candidate = windows[id]
    if (!candidate.open || candidate.minimized) return active
    return !active || candidate.zIndex > windows[active].zIndex ? id : active
  }, null)
  const [finderSidebar, setFinderSidebar] = useState<SidebarFilter>({ kind: 'all' })
  const [brightness, setBrightness] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('hd-wallpaper-brightness'))
      if (!Number.isNaN(saved) && saved >= 65 && saved <= 115) return saved
    } catch {
      // ignore storage failure
    }
    return 100
  })
  const reach = useReachability(sites)

  useEffect(() => {
    document.documentElement.style.setProperty('--wallpaper-brightness', String(brightness / 100))
    try {
      localStorage.setItem('hd-wallpaper-brightness', String(brightness))
    } catch {
      // ignore storage failure
    }
    if (uiStyle !== 'glass') return
    const raf = requestAnimationFrame(() => notifyGlassHosts())
    return () => cancelAnimationFrame(raf)
  }, [brightness, uiStyle])

  useEffect(() => {
    if (uiStyle !== 'glass') return
    const raf = requestAnimationFrame(() => notifyGlassHosts())
    return () => cancelAnimationFrame(raf)
  }, [
    uiStyle,
    windows.finder.open,
    windows.finder.minimized,
    windows.terminal.open,
    windows.terminal.minimized,
    windows.radar.open,
    windows.radar.minimized,
    activeId,
  ])

  useEffect(() => {
    if (
      windows.radar.open &&
      !windows.radar.minimized &&
      !reach.lastRun &&
      !reach.running &&
      reach.targets.length > 0
    ) {
      reach.run()
    }
  }, [
    windows.radar.open,
    windows.radar.minimized,
    reach.lastRun,
    reach.running,
    reach.targets.length,
    reach.run,
  ])

  const focusWindow = useCallback((id: WindowId) => {
    setWindows((prev) => raiseWindow(prev, id))
  }, [])

  const openFolder = useCallback(
    (category: string) => {
      setFinderSidebar({ kind: 'category', name: category })
      focusWindow('finder')
    },
    [focusWindow],
  )

  const toggleWindowFromDock = useCallback(
    (id: WindowId) => {
      const cur = windows[id]
      if (!cur.open || cur.minimized) {
        focusWindow(id)
        return
      }
      if (activeId === id) {
        setWindows((prev) => ({
          ...prev,
          [id]: { ...prev[id], minimized: true },
        }))
        return
      }
      focusWindow(id)
    },
    [windows, activeId, focusWindow],
  )

  const moveWindow = useCallback((id: WindowId, x: number, y: number) => {
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], x, y },
    }))
  }, [])

  const resizeWindow = useCallback((id: WindowId, width: number, height: number) => {
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], width, height },
    }))
  }, [])

  const closeWindow = useCallback((id: WindowId) => {
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], open: false, minimized: false, maximized: false },
    }))
  }, [])

  const minimizeWindow = useCallback((id: WindowId) => {
    setWindows((prev) => ({
      ...prev,
      [id]: { ...prev[id], minimized: true },
    }))
  }, [])

  const toggleMaximize = useCallback((id: WindowId) => {
    setWindows((prev) => {
      const next = raiseWindow(prev, id)
      return { ...next, [id]: { ...next[id], maximized: !prev[id].maximized } }
    })
  }, [])

  const arrangeWindows = useCallback(() => {
    setWindows((prev) => {
      const layout = buildInitialLayout()
      for (const id of WINDOW_IDS) {
        const { open, minimized, zIndex } = prev[id]
        layout[id] = { ...layout[id], open, minimized, zIndex }
      }
      return layout
    })
  }, [])

  useEffect(() => {
    const onResize = () => {
      setWindows((prev) => {
        const vw = window.innerWidth
        const vh = window.innerHeight
        const next = { ...prev }
        for (const id of WINDOW_IDS) {
          const w = next[id]
          const clampedWidth = Math.min(w.width, vw - 32)
          const clampedHeight = Math.min(w.height, Math.max(1, vh - 116))
          next[id] = {
            ...w,
            width: clampedWidth,
            height: clampedHeight,
            x: Math.min(Math.max(16, w.x), Math.max(16, vw - clampedWidth - 16)),
            y: Math.min(Math.max(40, w.y), Math.max(40, vh - clampedHeight - 76)),
          }
        }
        return next
      })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const pinnedSites = useMemo(
    () => sites.filter((s) => s.pinned && s.type === 'link' && s.url),
    [sites],
  )

  const onlineCount = useMemo(
    () => sites.filter((s) => (s.status ?? 'online') === 'online').length,
    [sites],
  )

  const finderSection = {
    all: '全部节点',
    favorites: '我的收藏',
    terminal: '终端 / 端口',
    category: finderSidebar.kind === 'category' ? finderSidebar.name : '',
  }[finderSidebar.kind]

  const finderVisible = windows.finder.open && !windows.finder.minimized
  const activeDesktopFolder =
    finderVisible && finderSidebar.kind === 'category'
      ? finderSidebar.name
      : null

  const activeAppId: WindowId | 'desktop' = activeId ?? 'desktop'

  const reachSummary = useMemo(() => {
    let up = 0
    let down = 0
    let sum = 0
    let count = 0
    for (const s of reach.targets) {
      const res = reach.results[s.id]
      if (!res) continue
      if (res.state === 'up') {
        up += 1
        if (typeof res.latency === 'number') {
          sum += res.latency
          count += 1
        }
      } else if (res.state === 'down' || res.state === 'blocked') {
        down += 1
      }
    }
    return {
      up,
      down,
      avgMs: count > 0 ? Math.round(sum / count) : null,
      running: reach.running,
    }
  }, [reach.targets, reach.results, reach.running])

  const activeAppName = activeId
    ? {
        finder: finderSidebar.kind === 'all' ? '服务中枢' : `服务中枢 · ${finderSection}`,
        terminal: '终端控制台',
        radar: '连通雷达',
      }[activeId]
    : meta.title

  return (
    <div className="desktop-os">
      <div className="desktop-wallpaper" aria-hidden="true">
        <div className="glass-ambient">
          <span className="glass-orb glass-orb-a" />
          <span className="glass-orb glass-orb-b" />
          <span className="glass-orb glass-orb-c" />
        </div>
        <svg className="wallpaper-svg" viewBox="0 0 1440 900" fill="none" preserveAspectRatio="xMidYMid slice">
          <circle cx="1140" cy="210" r="320" stroke="currentColor" strokeWidth="1" />
          <circle
            className="wallpaper-dashed-ring"
            cx="1140"
            cy="210"
            r="220"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="5 7"
          />
          <circle cx="280" cy="720" r="260" stroke="currentColor" strokeWidth="1" />
          <line x1="0" y1="210" x2="1440" y2="210" stroke="currentColor" strokeWidth="0.7" />
          <line x1="1140" y1="0" x2="1140" y2="900" stroke="currentColor" strokeWidth="0.7" />
        </svg>

        <div className="wallpaper-watermark">
          <p className="wallpaper-kicker">{meta.subtitle}</p>
          <p className="wallpaper-headline">{meta.headline}</p>
        </div>
      </div>

      <MenuBar
        title={meta.title}
        activeAppId={activeAppId}
        activeAppName={activeAppName}
        finderSidebar={finderSidebar}
        sites={sites}
        pinnedSites={pinnedSites}
        recentSites={recentSites}
        reachSummary={reachSummary}
        visibleCount={sites.length}
        onlineCount={onlineCount}
        mode={mode}
        onModeChange={onModeChange}
        onArrangeWindows={arrangeWindows}
        onOpenWindow={focusWindow}
        onMinimizeWindow={minimizeWindow}
        onCloseWindow={closeWindow}
        onSelectFolder={openFolder}
        onShowAllFinder={() => {
          setFinderSidebar({ kind: 'all' })
          focusWindow('finder')
        }}
        onRescanRadar={reach.run}
        onCopy={onCopy}
        onReload={onReload}
        reloading={reloading}
        onOpenPalette={onOpenPalette}
        theme={theme}
        onToggleTheme={onToggleTheme}
        uiStyle={uiStyle}
        onToggleUiStyle={onToggleUiStyle}
        finderOpen={finderVisible}
        terminalOpen={windows.terminal.open && !windows.terminal.minimized}
        radarOpen={windows.radar.open && !windows.radar.minimized}
        brightness={brightness}
        onBrightnessChange={setBrightness}
        repo={meta.repo}
      />

      <main className="desktop-stage">
        {error && !finderVisible && (
          <div className="desktop-config-error">
            <p role="status">{error}</p>
            <button type="button" className="btn-primary" onClick={onReload} disabled={reloading}>
              {reloading ? '正在重载…' : '重试加载'}
            </button>
          </div>
        )}

        <DesktopIcons
          sites={sites}
          mode={mode}
          activeFolder={activeDesktopFolder}
          onOpenFolder={openFolder}
        />

        <MacWindow
          title="服务中枢"
          subtitle={`Finder · ${finderSection}`}
          uiStyle={uiStyle}
          geometry={windows.finder}
          isActive={activeId === 'finder'}
          minWidth={540}
          minHeight={360}
          onFocus={() => focusWindow('finder')}
          onMove={(x, y) => moveWindow('finder', x, y)}
          onResize={(w, h) => resizeWindow('finder', w, h)}
          onClose={() => closeWindow('finder')}
          onMinimize={() => minimizeWindow('finder')}
          onToggleMaximize={() => toggleMaximize('finder')}
        >
          <FinderWindow
            sites={sites}
            favoriteIds={favoriteIds}
            onToggleFavorite={onToggleFavorite}
            mode={mode}
            onModeChange={onModeChange}
            sidebar={finderSidebar}
            onSidebarChange={setFinderSidebar}
            loading={loading}
            reloading={reloading}
            error={error}
            onReload={onReload}
            onCopy={onCopy}
            onOpenTerminal={() => focusWindow('terminal')}
          />
        </MacWindow>

        <MacWindow
          title="终端控制台"
          subtitle="SSH / RDP"
          variant="terminal"
          uiStyle={uiStyle}
          geometry={windows.terminal}
          isActive={activeId === 'terminal'}
          minWidth={380}
          minHeight={260}
          onFocus={() => focusWindow('terminal')}
          onMove={(x, y) => moveWindow('terminal', x, y)}
          onResize={(w, h) => resizeWindow('terminal', w, h)}
          onClose={() => closeWindow('terminal')}
          onMinimize={() => minimizeWindow('terminal')}
          onToggleMaximize={() => toggleMaximize('terminal')}
        >
          <TerminalWindow sites={sites} onCopy={onCopy} />
        </MacWindow>

        <MacWindow
          title="连通雷达"
          subtitle="Reachability"
          uiStyle={uiStyle}
          geometry={windows.radar}
          isActive={activeId === 'radar'}
          minWidth={300}
          minHeight={360}
          onFocus={() => focusWindow('radar')}
          onMove={(x, y) => moveWindow('radar', x, y)}
          onResize={(w, h) => resizeWindow('radar', w, h)}
          onClose={() => closeWindow('radar')}
          onMinimize={() => minimizeWindow('radar')}
          onToggleMaximize={() => toggleMaximize('radar')}
        >
          <RadarWindow reach={reach} recentSites={recentSites} />
        </MacWindow>
      </main>

      <Dock
        uiStyle={uiStyle}
        windows={windows}
        pinnedSites={pinnedSites}
        onToggleWindow={toggleWindowFromDock}
        onOpenPalette={onOpenPalette}
      />

      <div className="desktop-colophon">
        {meta.repo && (
          <a href={meta.repo} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        )}
        {meta.icp && (
          <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">
            {meta.icp}
          </a>
        )}
      </div>
    </div>
  )
}
