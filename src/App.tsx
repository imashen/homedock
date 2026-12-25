import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CommandPalette } from './components/CommandPalette'
import { notifyGlassHosts } from './components/glassPresets'
import { DesktopOS } from './components/desktop/DesktopOS'
import { MobileOS } from './components/mobile/MobileOS'
import { Toast } from './components/Toast'
import { DEFAULT_META, loadDashboard } from './config'
import { useIsMobile } from './hooks/useIsMobile'
import type { DashboardMeta, FilterMode, SiteMeta, UiStyle } from './types'

type Theme = 'light' | 'dark'

function readPreference(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function savePreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Keep preferences available in memory when browser storage is unavailable.
  }
}

function readSiteIds(key: string): string[] {
  try {
    const parsed: unknown = JSON.parse(readPreference(key) ?? '[]')
    return Array.isArray(parsed)
      ? [...new Set(parsed.filter((id): id is string => typeof id === 'string'))]
      : []
  } catch {
    return []
  }
}

export default function App() {
  const isMobile = useIsMobile()

  const [meta, setMeta] = useState<DashboardMeta>(DEFAULT_META)
  const [sites, setSites] = useState<SiteMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [reloading, setReloading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [mode, setMode] = useState<FilterMode>('all')
  const [query, setQuery] = useState('')
  const [paletteOpen, setPaletteOpen] = useState(false)

  const [recent, setRecent] = useState(() => readSiteIds('hd-recent'))
  const [favoriteIds, setFavoriteIds] = useState(() => readSiteIds('hd-favorites'))

  useEffect(() => {
    savePreference('hd-recent', JSON.stringify(recent))
  }, [recent])

  useEffect(() => {
    savePreference('hd-favorites', JSON.stringify(favoriteIds))
  }, [favoriteIds])

  const toggleFavorite = useCallback((id: string) => {
    setFavoriteIds((previous) => previous.includes(id)
      ? previous.filter((favorite) => favorite !== id)
      : [id, ...previous])
  }, [])

  const recordVisit = useCallback((id: string) => {
    setRecent((prev) => [id, ...prev.filter((item) => item !== id)].slice(0, 6))
  }, [])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null
      if (!anchor) return
      const matched = sites.find((site) => {
        if (!site.url) return false
        try {
          return new URL(site.url, window.location.href).href === anchor.href
        } catch {
          return false
        }
      })
      if (matched) recordVisit(matched.id)
    }
    document.addEventListener('click', handler, true)
    return () => document.removeEventListener('click', handler, true)
  }, [sites, recordVisit])

  const recentSites = useMemo(() => {
    const byId = new Map(sites.map((s) => [s.id, s]))
    return recent.map((id) => byId.get(id)).filter((s): s is SiteMeta => Boolean(s))
  }, [recent, sites])

  const [themePreference, setThemePreference] = useState<Theme | null>(() => {
    const saved = readPreference('hd-theme')
    return saved === 'light' || saved === 'dark' ? saved : null
  })
  const [systemTheme, setSystemTheme] = useState<Theme>(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  )
  const theme = themePreference ?? systemTheme

  const [uiStyle, setUiStyle] = useState<UiStyle>(() =>
    readPreference('hd-style-preference') === 'paper' ? 'paper' : 'glass',
  )

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemTheme(media.matches ? 'dark' : 'light')
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  const themeTimer = useRef<number | null>(null)

  const triggerSwitchTransition = useCallback(() => {
    document.documentElement.dataset.themeSwitching = 'true'
    if (themeTimer.current) window.clearTimeout(themeTimer.current)
    themeTimer.current = window.setTimeout(() => {
      delete document.documentElement.dataset.themeSwitching
    }, 320)
  }, [])

  const toggleTheme = useCallback(() => {
    triggerSwitchTransition()
    const next = theme === 'light' ? 'dark' : 'light'
    setThemePreference(next)
    savePreference('hd-theme', next)
  }, [theme, triggerSwitchTransition])

  const toggleUiStyle = useCallback(() => {
    triggerSwitchTransition()
    const next = uiStyle === 'paper' ? 'glass' : 'paper'
    setUiStyle(next)
    savePreference('hd-style-preference', next)
  }, [uiStyle, triggerSwitchTransition])

  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const toastTimer = useRef<number | null>(null)

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 2200)
  }, [])

  const copyToClipboard = useCallback(
    (text: string, label: string) => {
      if (!navigator.clipboard) {
        showToast(`请手动复制：${text}`)
        return
      }
      navigator.clipboard.writeText(text).then(
        () => showToast(`已复制 ${label}：${text}`),
        () => showToast('复制失败，请手动复制'),
      )
    },
    [showToast],
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    if (uiStyle !== 'glass') return
    const raf = requestAnimationFrame(() => notifyGlassHosts())
    const timer = window.setTimeout(() => notifyGlassHosts(), 120)
    const settleTimer = window.setTimeout(() => notifyGlassHosts(), 350)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(timer)
      window.clearTimeout(settleTimer)
    }
  }, [theme, uiStyle])

  useEffect(() => {
    document.documentElement.dataset.style = uiStyle
  }, [uiStyle])

  useEffect(() => () => {
    if (themeTimer.current !== null) window.clearTimeout(themeTimer.current)
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    delete document.documentElement.dataset.themeSwitching
  }, [])

  useEffect(() => {
    document.title = `${meta.title} · HomeDock OS`
  }, [meta.title])

  const configRequest = useRef<AbortController | null>(null)
  const hasLoadedConfig = useRef(false)
  const loadConfig = useCallback(async (initial: boolean) => {
    configRequest.current?.abort()
    const controller = new AbortController()
    configRequest.current = controller
    if (!initial) setReloading(true)

    try {
      const data = await loadDashboard(controller.signal)
      if (controller.signal.aborted) return
      if (!data.sites.length) throw new Error('未读取到任何服务，请检查 config/sites.yaml')

      hasLoadedConfig.current = true
      setMeta(data.meta)
      setSites(data.sites)
      setError(null)
      if (!initial) showToast(`已重新加载 ${data.sites.length} 个服务节点`)
    } catch (cause: unknown) {
      if (controller.signal.aborted) return
      const message = cause instanceof Error ? cause.message : String(cause)
      if (hasLoadedConfig.current) showToast(`重载失败，继续显示上次加载的配置：${message}`)
      else setError(message)
    } finally {
      if (configRequest.current === controller && !controller.signal.aborted) {
        configRequest.current = null
        setLoading(false)
        setReloading(false)
      }
    }
  }, [showToast])

  useEffect(() => {
    void loadConfig(true)
    return () => configRequest.current?.abort()
  }, [loadConfig])

  const handleReload = useCallback(() => {
    void loadConfig(false)
  }, [loadConfig])

  const openPalette = useCallback(() => setPaletteOpen(true), [])
  const closePalette = useCallback(() => setPaletteOpen(false), [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.repeat || e.altKey) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !paletteOpen) {
        const target = e.target instanceof HTMLElement ? e.target : null
        if (!target?.isContentEditable && !target?.closest('input, textarea, select')) {
          e.preventDefault()
          openPalette()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openPalette, paletteOpen])

  return (
    <>
      {isMobile ? (
        <MobileOS
          meta={meta}
          sites={sites}
          recentSites={recentSites}
          favoriteIds={favoriteIds}
          onToggleFavorite={toggleFavorite}
          loading={loading}
          reloading={reloading}
          error={error}
          mode={mode}
          onModeChange={setMode}
          theme={theme}
          onToggleTheme={toggleTheme}
          uiStyle={uiStyle}
          onToggleUiStyle={toggleUiStyle}
          onReload={handleReload}
          onCopy={copyToClipboard}
          onOpenPalette={openPalette}
        />
      ) : (
        <DesktopOS
          meta={meta}
          sites={sites}
          recentSites={recentSites}
          favoriteIds={favoriteIds}
          onToggleFavorite={toggleFavorite}
          loading={loading}
          reloading={reloading}
          error={error}
          mode={mode}
          onModeChange={setMode}
          theme={theme}
          onToggleTheme={toggleTheme}
          uiStyle={uiStyle}
          onToggleUiStyle={toggleUiStyle}
          onReload={handleReload}
          onCopy={copyToClipboard}
          onOpenPalette={openPalette}
        />
      )}

      <CommandPalette
        open={paletteOpen}
        uiStyle={uiStyle}
        sites={sites}
        favoriteIds={favoriteIds}
        onToggleFavorite={toggleFavorite}
        query={query}
        onQueryChange={setQuery}
        onClose={closePalette}
        onCopy={copyToClipboard}
        onVisit={(site) => recordVisit(site.id)}
      />

      <Toast message={toastMsg} />
    </>
  )
}
