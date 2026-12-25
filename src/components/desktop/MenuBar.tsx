import { useEffect, useMemo, useRef, useState } from 'react'
import { accessCommand, formatEndpoint } from '../../config'
import type { FilterMode, SidebarFilter, SiteMeta, UiStyle, WindowId } from '../../types'
import { GLASS_MENUBAR_PROPS, GLASS_POPOVER_OPTICS } from '../glassPresets'
import { IndexIcon } from '../IndexIcon'
import { GlassCard, GlassLayer } from '../liquid-glass'
import { LiveClock } from '../LiveClock'
import { ServiceIcon } from '../ServiceIcon'
import { StyleIcon } from '../StyleIcon'
import { ClockCenter } from './ClockCenter'
import { ControlCenter } from './ControlCenter'
import { SiriSearch } from './SiriSearch'

interface MenuBarProps {
  title: string
  activeAppId: WindowId | 'desktop'
  activeAppName: string
  finderSidebar: SidebarFilter
  sites: SiteMeta[]
  pinnedSites: SiteMeta[]
  recentSites: SiteMeta[]
  reachSummary: {
    up: number
    down: number
    avgMs: number | null
    running: boolean
  }
  visibleCount: number
  onlineCount: number
  mode: FilterMode
  onModeChange: (m: FilterMode) => void
  onArrangeWindows: () => void
  onOpenWindow: (id: WindowId) => void
  onMinimizeWindow: (id: WindowId) => void
  onCloseWindow: (id: WindowId) => void
  onSelectFolder: (category: string) => void
  onShowAllFinder: () => void
  onRescanRadar: () => void
  onCopy: (text: string, label: string) => void
  onReload: () => void
  reloading: boolean
  onOpenPalette: () => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  uiStyle: UiStyle
  onToggleUiStyle: () => void
  finderOpen: boolean
  terminalOpen: boolean
  radarOpen: boolean
  brightness: number
  onBrightnessChange: (v: number) => void
  repo?: string
}

const SCOPE_OPTIONS: { key: FilterMode; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'internal', label: '内网' },
  { key: 'external', label: '外网' },
]

export function MenuBar({
  title,
  activeAppId,
  activeAppName,
  finderSidebar,
  sites,
  pinnedSites,
  recentSites,
  reachSummary,
  visibleCount,
  onlineCount,
  mode,
  onModeChange,
  onArrangeWindows,
  onOpenWindow,
  onMinimizeWindow,
  onCloseWindow,
  onSelectFolder,
  onShowAllFinder,
  onRescanRadar,
  onCopy,
  onReload,
  reloading,
  onOpenPalette,
  theme,
  onToggleTheme,
  uiStyle,
  onToggleUiStyle,
  finderOpen,
  terminalOpen,
  radarOpen,
  brightness,
  onBrightnessChange,
  repo,
}: MenuBarProps) {
  const [openMenu, setOpenMenu] = useState<'none' | 'apple' | 'app' | 'siri' | 'cc' | 'clock'>('none')
  const appleWrapRef = useRef<HTMLDivElement>(null)
  const appWrapRef = useRef<HTMLDivElement>(null)
  const siriWrapRef = useRef<HTMLDivElement>(null)
  const ccWrapRef = useRef<HTMLDivElement>(null)
  const clockWrapRef = useRef<HTMLDivElement>(null)
  const activeIdx = Math.max(0, SCOPE_OPTIONS.findIndex((o) => o.key === mode))

  const finderPreview = useMemo(() => {
    const scoped = sites.filter((s) => {
      if (mode === 'internal' && s.scope !== 'internal' && s.scope !== 'both') return false
      if (mode === 'external' && s.scope !== 'external' && s.scope !== 'both') return false
      return true
    })
    if (finderSidebar.kind === 'category') {
      const matched = scoped.filter((s) => s.category === finderSidebar.name)
      return {
        mode: 'items' as const,
        total: matched.length,
        items: matched.slice(0, 6),
      }
    }
    const map = new Map<string, number>()
    for (const s of scoped) {
      map.set(s.category, (map.get(s.category) ?? 0) + 1)
    }
    return {
      mode: 'categories' as const,
      categories: Array.from(map.entries()).map(([name, count]) => ({ name, count })),
    }
  }, [sites, mode, finderSidebar])

  const terminalHosts = useMemo(
    () => sites.filter((s) => s.type === 'info'),
    [sites],
  )

  const radarQuickSites = useMemo(
    () => (recentSites.length > 0 ? recentSites : pinnedSites).slice(0, 4),
    [recentSites, pinnedSites],
  )

  useEffect(() => {
    if (openMenu === 'none') return
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (openMenu === 'apple' && appleWrapRef.current?.contains(target)) return
      if (openMenu === 'app' && appWrapRef.current?.contains(target)) return
      if (openMenu === 'siri' && siriWrapRef.current?.contains(target)) return
      if (openMenu === 'cc' && ccWrapRef.current?.contains(target)) return
      if (openMenu === 'clock' && clockWrapRef.current?.contains(target)) return
      setOpenMenu('none')
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu('none')
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [openMenu])

  const runAndClose = (action: () => void) => {
    setOpenMenu('none')
    action()
  }

  return (
    <header className="mac-menubar">
      {uiStyle === 'glass' && (
        <div className="menubar-glass-bg" data-glass-host="" aria-hidden="true">
          <GlassLayer {...GLASS_MENUBAR_PROPS} />
        </div>
      )}
      <div className="menubar-left">
        <div className="menubar-apple-wrap" ref={appleWrapRef}>
          <button
            type="button"
            className={`menubar-apple-btn${openMenu === 'apple' ? ' is-open' : ''}`}
            onClick={() => setOpenMenu((prev) => (prev === 'apple' ? 'none' : 'apple'))}
            onPointerEnter={() => {
              if (openMenu === 'app') setOpenMenu('apple')
            }}
            aria-haspopup="menu"
            aria-expanded={openMenu === 'apple'}
            aria-label={`${title} 系统菜单`}
            title={`${title} 系统菜单`}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.1" strokeLinecap="round" aria-hidden="true">
              <line x1="12" y1="3.5" x2="12" y2="20.5" />
              <line x1="4.6" y1="7.75" x2="19.4" y2="16.25" />
              <line x1="19.4" y1="7.75" x2="4.6" y2="16.25" />
              <circle cx="12" cy="12" r="2.2" fill="var(--bg)" />
            </svg>
          </button>

          {openMenu === 'apple' &&
            (uiStyle === 'glass' ? (
              <GlassCard
                optics={GLASS_POPOVER_OPTICS}
                tint={0.56}
                blur={10}
                role="menu"
                aria-label={`${title} 系统菜单`}
                className="menubar-dropdown menubar-glass-dropdown rounded-[18px]"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(onReload)}
                  disabled={reloading}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                      <polyline points="21 3 21 9 15 9" />
                    </svg>
                  </span>
                  <span>{reloading ? '同步配置中…' : '重载配置'}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(onArrangeWindows)}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="8" height="7" rx="1.5" />
                      <rect x="13" y="4" width="8" height="16" rx="1.5" />
                      <rect x="3" y="13" width="8" height="7" rx="1.5" />
                    </svg>
                  </span>
                  <span>整理窗口</span>
                </button>

                <div className="menubar-menu-divider" role="separator" />

                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(() => onOpenWindow('finder'))}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    </svg>
                  </span>
                  <span>服务中枢</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(() => onOpenWindow('terminal'))}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="4 17 10 11 4 5" />
                      <line x1="12" y1="19" x2="20" y2="19" />
                    </svg>
                  </span>
                  <span>终端控制台</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(() => onOpenWindow('radar'))}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="8.5" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </span>
                  <span>连通雷达</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(onOpenPalette)}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <IndexIcon size={13} />
                  </span>
                  <span>服务索引…</span>
                  <kbd className="menubar-menu-kbd">⌘K</kbd>
                </button>

                {repo && (
                  <>
                    <div className="menubar-menu-divider" role="separator" />
                    <a
                      role="menuitem"
                      className="menubar-menu-item"
                      href={repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setOpenMenu('none')}
                    >
                      <span className="menubar-menu-icon" aria-hidden="true">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                        </svg>
                      </span>
                      <span>GitHub 仓库</span>
                      <span className="menubar-menu-kbd">↗</span>
                    </a>
                  </>
                )}
              </GlassCard>
            ) : (
              <div
                className="menubar-dropdown"
                role="menu"
                aria-label={`${title} 系统菜单`}
              >
                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(onReload)}
                  disabled={reloading}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
                      <polyline points="21 3 21 9 15 9" />
                    </svg>
                  </span>
                  <span>{reloading ? '同步配置中…' : '重载配置'}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(onArrangeWindows)}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="8" height="7" rx="1.5" />
                      <rect x="13" y="4" width="8" height="16" rx="1.5" />
                      <rect x="3" y="13" width="8" height="7" rx="1.5" />
                    </svg>
                  </span>
                  <span>整理窗口</span>
                </button>

                <div className="menubar-menu-divider" role="separator" />

                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(() => onOpenWindow('finder'))}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    </svg>
                  </span>
                  <span>服务中枢</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(() => onOpenWindow('terminal'))}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="4 17 10 11 4 5" />
                      <line x1="12" y1="19" x2="20" y2="19" />
                    </svg>
                  </span>
                  <span>终端控制台</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(() => onOpenWindow('radar'))}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="8.5" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </span>
                  <span>连通雷达</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="menubar-menu-item"
                  onClick={() => runAndClose(onOpenPalette)}
                >
                  <span className="menubar-menu-icon" aria-hidden="true">
                    <IndexIcon size={13} />
                  </span>
                  <span>服务索引…</span>
                  <kbd className="menubar-menu-kbd">⌘K</kbd>
                </button>

                {repo && (
                  <>
                    <div className="menubar-menu-divider" role="separator" />
                    <a
                      role="menuitem"
                      className="menubar-menu-item"
                      href={repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setOpenMenu('none')}
                    >
                      <span className="menubar-menu-icon" aria-hidden="true">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                        </svg>
                      </span>
                      <span>GitHub 仓库</span>
                      <span className="menubar-menu-kbd">↗</span>
                    </a>
                  </>
                )}
              </div>
            ))}
        </div>

        <div className="menubar-app-wrap" ref={appWrapRef}>
          <button
            type="button"
            className={`menubar-app-btn${openMenu === 'app' ? ' is-open' : ''}`}
            onClick={() => setOpenMenu((prev) => (prev === 'app' ? 'none' : 'app'))}
            onPointerEnter={() => {
              if (openMenu === 'apple') setOpenMenu('app')
            }}
            aria-haspopup="menu"
            aria-expanded={openMenu === 'app'}
            aria-label={`${activeAppName} 应用菜单`}
            title={activeAppName}
          >
            {activeAppName}
          </button>

          {openMenu === 'app' && (() => {
            const appMenuBody = (
              <>
                {activeAppId === 'radar' && (
                  <>
                    <div className="menubar-menu-section">
                      连通状态 · 可达 {reachSummary.up} · 不可达 {reachSummary.down}
                      {reachSummary.avgMs !== null ? ` · ${reachSummary.avgMs}ms` : ''}
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      className="menubar-menu-item"
                      disabled={reachSummary.running}
                      onClick={() => runAndClose(onRescanRadar)}
                    >
                      <span className="menubar-menu-icon" aria-hidden="true">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="8.5" />
                          <path d="M12 12 17.5 6.5" />
                        </svg>
                      </span>
                      <span className="menubar-menu-item-label">
                        {reachSummary.running ? '正在探测…' : '立即重新探测'}
                      </span>
                    </button>

                    {radarQuickSites.length > 0 && (
                      <>
                        <div className="menubar-menu-divider" role="separator" />
                        <div className="menubar-menu-section">
                          {recentSites.length > 0 ? '最近访问' : '常用服务'}
                        </div>
                        {radarQuickSites.map((s) => (
                          <a
                            key={s.id}
                            role="menuitem"
                            className="menubar-menu-item"
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setOpenMenu('none')}
                          >
                            <span className="menubar-menu-icon" aria-hidden="true">
                              <ServiceIcon site={s} size={13} />
                            </span>
                            <span className="menubar-menu-item-label">{s.name}</span>
                            <span className="menubar-menu-sub">{formatEndpoint(s)}</span>
                          </a>
                        ))}
                      </>
                    )}

                    <div className="menubar-menu-divider" role="separator" />
                    <button
                      type="button"
                      role="menuitem"
                      className="menubar-menu-item"
                      onClick={() => runAndClose(() => onMinimizeWindow('radar'))}
                    >
                      <span className="menubar-menu-item-label">隐藏 连通雷达</span>
                      <kbd className="menubar-menu-kbd">⌘H</kbd>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="menubar-menu-item"
                      onClick={() => runAndClose(() => onCloseWindow('radar'))}
                    >
                      <span className="menubar-menu-item-label">关闭 连通雷达</span>
                      <kbd className="menubar-menu-kbd">⌘W</kbd>
                    </button>
                  </>
                )}

                {activeAppId === 'finder' && (
                  <>
                    {finderPreview.mode === 'items' && finderSidebar.kind === 'category' ? (
                      <>
                        <div className="menubar-menu-section">
                          {finderSidebar.name}
                          {finderPreview.total > finderPreview.items.length
                            ? `（前 ${finderPreview.items.length} / ${finderPreview.total} 项）`
                            : `（${finderPreview.total} 项）`}
                        </div>
                        {finderPreview.items.map((s) =>
                          s.type === 'link' && s.url ? (
                            <a
                              key={s.id}
                              role="menuitem"
                              className="menubar-menu-item"
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => setOpenMenu('none')}
                            >
                              <span className="menubar-menu-icon" aria-hidden="true">
                                <ServiceIcon site={s} size={13} />
                              </span>
                              <span className="menubar-menu-item-label">{s.name}</span>
                              <span className="menubar-menu-sub">{formatEndpoint(s)}</span>
                            </a>
                          ) : (
                            <button
                              key={s.id}
                              type="button"
                              role="menuitem"
                              className="menubar-menu-item"
                              onClick={() =>
                                runAndClose(() =>
                                  onCopy(accessCommand(s) ?? s.host ?? s.name, s.name),
                                )
                              }
                            >
                              <span className="menubar-menu-icon" aria-hidden="true">
                                <ServiceIcon site={s} size={13} />
                              </span>
                              <span className="menubar-menu-item-label">{s.name}</span>
                              <span className="menubar-menu-sub">{s.host ?? '复制命令'}</span>
                            </button>
                          ),
                        )}
                        <div className="menubar-menu-divider" role="separator" />
                        <button
                          type="button"
                          role="menuitem"
                          className="menubar-menu-item"
                          onClick={() => runAndClose(onShowAllFinder)}
                        >
                          <span className="menubar-menu-item-label">查看全部服务节点</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="menubar-menu-section">服务目录</div>
                        {finderPreview.mode === 'categories' &&
                          finderPreview.categories.slice(0, 7).map((cat) => (
                            <button
                              key={cat.name}
                              type="button"
                              role="menuitem"
                              className="menubar-menu-item"
                              onClick={() => runAndClose(() => onSelectFolder(cat.name))}
                            >
                              <span className="menubar-menu-item-label">{cat.name}</span>
                              <span className="menubar-menu-sub">{cat.count} 项</span>
                            </button>
                          ))}
                      </>
                    )}

                    <div className="menubar-menu-divider" role="separator" />
                    <button
                      type="button"
                      role="menuitem"
                      className="menubar-menu-item"
                      onClick={() => runAndClose(() => onMinimizeWindow('finder'))}
                    >
                      <span className="menubar-menu-item-label">隐藏 服务中枢</span>
                      <kbd className="menubar-menu-kbd">⌘H</kbd>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="menubar-menu-item"
                      onClick={() => runAndClose(() => onCloseWindow('finder'))}
                    >
                      <span className="menubar-menu-item-label">关闭 服务中枢</span>
                      <kbd className="menubar-menu-kbd">⌘W</kbd>
                    </button>
                  </>
                )}

                {activeAppId === 'terminal' && (
                  <>
                    <div className="menubar-menu-section">快速复制连接命令</div>
                    {terminalHosts.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        role="menuitem"
                        className="menubar-menu-item"
                        onClick={() =>
                          runAndClose(() =>
                            onCopy(accessCommand(s) ?? s.host ?? s.name, s.name),
                          )
                        }
                      >
                        <span className="menubar-menu-icon" aria-hidden="true">
                          <ServiceIcon site={s} size={13} />
                        </span>
                        <span className="menubar-menu-item-label">{s.name}</span>
                        <span className="menubar-menu-sub">{s.host ?? ''}</span>
                      </button>
                    ))}

                    <div className="menubar-menu-divider" role="separator" />
                    <button
                      type="button"
                      role="menuitem"
                      className="menubar-menu-item"
                      onClick={() => runAndClose(() => onMinimizeWindow('terminal'))}
                    >
                      <span className="menubar-menu-item-label">隐藏 终端控制台</span>
                      <kbd className="menubar-menu-kbd">⌘H</kbd>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="menubar-menu-item"
                      onClick={() => runAndClose(() => onCloseWindow('terminal'))}
                    >
                      <span className="menubar-menu-item-label">关闭 终端控制台</span>
                      <kbd className="menubar-menu-kbd">⌘W</kbd>
                    </button>
                  </>
                )}

                {activeAppId === 'desktop' && (
                  <>
                    <div className="menubar-menu-section">常用快捷服务</div>
                    {pinnedSites.slice(0, 5).map((s) => (
                      <a
                        key={s.id}
                        role="menuitem"
                        className="menubar-menu-item"
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setOpenMenu('none')}
                      >
                        <span className="menubar-menu-icon" aria-hidden="true">
                          <ServiceIcon site={s} size={13} />
                        </span>
                        <span className="menubar-menu-item-label">{s.name}</span>
                        <span className="menubar-menu-sub">{formatEndpoint(s)}</span>
                      </a>
                    ))}
                    <button
                      type="button"
                      role="menuitem"
                      className="menubar-menu-item"
                      onClick={() => runAndClose(onShowAllFinder)}
                    >
                      <span className="menubar-menu-item-label">打开服务中枢</span>
                    </button>

                    <div className="menubar-menu-divider" role="separator" />
                    <button
                      type="button"
                      role="menuitem"
                      className="menubar-menu-item"
                      onClick={() => runAndClose(onArrangeWindows)}
                    >
                      <span className="menubar-menu-item-label">整理桌面窗口</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="menubar-menu-item"
                      onClick={() => runAndClose(() => onOpenWindow('radar'))}
                    >
                      <span className="menubar-menu-item-label">打开连通雷达</span>
                    </button>
                  </>
                )}
              </>
            )
            return uiStyle === 'glass' ? (
              <GlassCard
                optics={GLASS_POPOVER_OPTICS}
                tint={0.56}
                blur={10}
                role="menu"
                aria-label={`${activeAppName} 菜单`}
                className="menubar-dropdown menubar-app-dropdown menubar-glass-dropdown rounded-[18px]"
              >
                {appMenuBody}
              </GlassCard>
            ) : (
              <div
                className="menubar-dropdown menubar-app-dropdown"
                role="menu"
                aria-label={`${activeAppName} 菜单`}
              >
                {appMenuBody}
              </div>
            )
          })()}
        </div>

        <button type="button" className="menubar-item" onClick={onArrangeWindows}>
          整理窗口
        </button>
      </div>

      <div className="menubar-center">
        <span className="menubar-status-pill is-authed">
          <span className="menubar-status-dot" aria-hidden="true" />
          NetBird · {visibleCount} 节点 · {onlineCount} 在线
        </span>
      </div>

      <div className="menubar-right">
        <div className="menubar-scope" role="tablist" aria-label="网络范围筛选">
          <span
            className="menubar-scope-thumb"
            style={{ transform: `translateX(${activeIdx * 100}%)` }}
            aria-hidden="true"
          />
          {SCOPE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              role="tab"
              aria-selected={mode === opt.key}
              className={`menubar-scope-btn${mode === opt.key ? ' is-active' : ''}`}
              onClick={() => onModeChange(opt.key)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="menubar-icon-btn"
          onClick={onOpenPalette}
          title="服务索引 (⌘K)"
          aria-label="服务索引"
        >
          <IndexIcon size={13} />
        </button>

        <div className="menubar-siri-wrap" ref={siriWrapRef}>
          <button
            type="button"
            className={`menubar-icon-btn menubar-siri-btn${openMenu === 'siri' ? ' is-open' : ''}`}
            onClick={() => setOpenMenu((prev) => (prev === 'siri' ? 'none' : 'siri'))}
            aria-label="网页搜索"
            aria-haspopup="dialog"
            aria-expanded={openMenu === 'siri'}
            title="网页搜索（支持多引擎切换）"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <defs>
                <radialGradient id="siriOrbBase" cx="35%" cy="30%" r="72%">
                  <stop offset="0%" stopColor="#A6F4FF" />
                  <stop offset="38%" stopColor="#4F8BFF" />
                  <stop offset="72%" stopColor="#B15EFF" />
                  <stop offset="100%" stopColor="#FF4F9A" />
                </radialGradient>
                <linearGradient id="siriOrbWave" x1="4" y1="6" x2="20" y2="18" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                  <stop offset="50%" stopColor="#72F2FF" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#FF8AD4" stopOpacity="0.85" />
                </linearGradient>
              </defs>
              <circle cx="12" cy="12" r="9.5" fill="url(#siriOrbBase)" />
              <path
                d="M4.5 12.2c2.8-3.4 5.2-3.4 7.5 0s4.7 3.4 7.5 0"
                stroke="url(#siriOrbWave)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M5.2 10.6c2.6 2.8 4.8 2.8 6.8 0s4.2-2.8 6.8 0"
                stroke="rgba(255,255,255,0.68)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="9.5" stroke="rgba(255,255,255,0.55)" strokeWidth="0.9" />
            </svg>
          </button>

          {openMenu === 'siri' && <SiriSearch uiStyle={uiStyle} onClose={() => setOpenMenu('none')} />}
        </div>

        <button
          type="button"
          className={`menubar-icon-btn menubar-style-btn${uiStyle === 'glass' ? ' is-glass-active' : ''}`}
          onClick={onToggleUiStyle}
          aria-pressed={uiStyle === 'glass'}
          aria-label={uiStyle === 'glass' ? '界面风格：液态玻璃（点击切换经典纸感）' : '界面风格：经典纸感（点击切换液态玻璃）'}
          title={uiStyle === 'glass' ? '当前为液态玻璃，点击切换经典纸感' : '当前为经典纸感，点击切换液态玻璃'}
        >
          <span key={uiStyle} className="theme-icon-swap">
            <StyleIcon uiStyle={uiStyle} size={13} />
          </span>
        </button>

        <div className="menubar-cc-wrap" ref={ccWrapRef}>
          <button
            type="button"
            className={`menubar-icon-btn menubar-cc-btn${openMenu === 'cc' ? ' is-open' : ''}`}
            onClick={() => setOpenMenu((prev) => (prev === 'cc' ? 'none' : 'cc'))}
            aria-label="控制中心"
            aria-expanded={openMenu === 'cc'}
            aria-haspopup="dialog"
            title="控制中心"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <rect x="3" y="4.5" width="18" height="6.2" rx="3.1" />
              <circle cx="8" cy="7.6" r="1.7" fill="currentColor" stroke="none" />
              <rect x="3" y="13.3" width="18" height="6.2" rx="3.1" />
              <circle cx="16" cy="16.4" r="1.7" fill="currentColor" stroke="none" />
            </svg>
          </button>

          {openMenu === 'cc' && (
            <ControlCenter
              uiStyle={uiStyle}
              onToggleUiStyle={onToggleUiStyle}
              theme={theme}
              onToggleTheme={onToggleTheme}
              mode={mode}
              onModeChange={onModeChange}
              visibleCount={visibleCount}
              onlineCount={onlineCount}
              finderOpen={finderOpen}
              terminalOpen={terminalOpen}
              radarOpen={radarOpen}
              reloading={reloading}
              onReload={onReload}
              onArrangeWindows={onArrangeWindows}
              onOpenWindow={onOpenWindow}
              onOpenPalette={onOpenPalette}
              brightness={brightness}
              onBrightnessChange={onBrightnessChange}
              onClose={() => setOpenMenu('none')}
            />
          )}
        </div>

        <div className="menubar-clock-wrap" ref={clockWrapRef}>
          <button
            type="button"
            className={`menubar-clock-btn${openMenu === 'clock' ? ' is-open' : ''}`}
            onClick={() => setOpenMenu((prev) => (prev === 'clock' ? 'none' : 'clock'))}
            aria-label="打开日期与时间详情"
            aria-haspopup="dialog"
            aria-expanded={openMenu === 'clock'}
            title="点击查看日历与世界时钟"
          >
            <LiveClock format="short-date" className="menubar-date" />
            <LiveClock format="hm" className="menubar-clock-time" />
          </button>

          {openMenu === 'clock' && <ClockCenter uiStyle={uiStyle} />}
        </div>
      </div>
    </header>
  )
}
