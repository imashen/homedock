import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { accessCommand, formatEndpoint } from '../config'
import type { SiteMeta, UiStyle } from '../types'
import { GLASS_POPOVER_OPTICS } from './glassPresets'
import { IndexIcon } from './IndexIcon'
import { GlassCard } from './liquid-glass'
import { ServiceIcon } from './ServiceIcon'

type PaletteScope = 'all' | 'internal' | 'external' | 'info' | 'favorites'

interface CommandPaletteProps {
  open: boolean
  uiStyle: UiStyle
  sites: SiteMeta[]
  query: string
  favoriteIds: string[]
  onQueryChange: (q: string) => void
  onToggleFavorite: (id: string) => void
  onClose: () => void
  onCopy: (text: string, label: string) => void
  onVisit?: (site: SiteMeta) => void
}

const PALETTE_SCOPES: { key: PaletteScope; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'internal', label: '内网' },
  { key: 'external', label: '外网' },
  { key: 'info', label: '终端 / 端口' },
  { key: 'favorites', label: '收藏' },
]

function normalizeSearch(text: string) {
  return text.normalize('NFKC').toLowerCase().trim()
}

export function CommandPalette({ open, ...props }: CommandPaletteProps) {
  return open ? <PaletteDialog {...props} /> : null
}

function PaletteDialog({
  uiStyle,
  sites,
  query,
  favoriteIds,
  onQueryChange,
  onToggleFavorite,
  onClose,
  onCopy,
  onVisit,
}: Omit<CommandPaletteProps, 'open'>) {
  const [scope, setScope] = useState<PaletteScope>('all')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [announceSelection, setAnnounceSelection] = useState(false)
  const [thumb, setThumb] = useState<{ left: number; top: number; width: number; height: number } | null>(null)
  const resultsId = useId()
  const backdropRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const pillRefs = useRef<Partial<Record<PaletteScope, HTMLButtonElement | null>>>({})

  useLayoutEffect(() => {
    const previousFocus = document.activeElement
    const backdrop = backdropRef.current
    const viewport = window.visualViewport
    const syncViewport = () => {
      if (!backdrop || !viewport) return
      backdrop.style.setProperty('--palette-viewport-height', `${viewport.height}px`)
      backdrop.style.setProperty('--palette-viewport-top', `${viewport.offsetTop}px`)
    }
    syncViewport()
    viewport?.addEventListener('resize', syncViewport)
    viewport?.addEventListener('scroll', syncViewport)
    inputRef.current?.focus({ preventScroll: true })

    return () => {
      viewport?.removeEventListener('resize', syncViewport)
      viewport?.removeEventListener('scroll', syncViewport)
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true })
      }
    }
  }, [])

  useLayoutEffect(() => {
    const syncThumb = () => {
      const activeButton = pillRefs.current[scope]
      if (activeButton) {
        setThumb({
          left: activeButton.offsetLeft,
          top: activeButton.offsetTop,
          width: activeButton.offsetWidth,
          height: activeButton.offsetHeight,
        })
      }
    }
    syncThumb()
    window.addEventListener('resize', syncThumb)
    return () => window.removeEventListener('resize', syncThumb)
  }, [scope])

  const favorites = useMemo(() => new Set(favoriteIds), [favoriteIds])
  const searchIndex = useMemo(() => sites.map((site, position) => {
    const endpoint = formatEndpoint(site)
    const command = accessCommand(site)
    const searchableFields = [
      site.name,
      site.description,
      site.category,
      site.url,
      site.host,
      endpoint,
      command,
      site.note,
      ...(site.ports ?? []),
      ...(site.tags ?? []),
    ]
    return {
      site,
      key: `${site.id}-${position}`,
      endpoint,
      command,
      name: normalizeSearch(site.name),
      text: normalizeSearch(searchableFields.filter(Boolean).join(' ')),
    }
  }), [sites])

  const searchText = normalizeSearch(query)
  const matches = useMemo(() => {
    const terms = searchText.split(/\s+/).filter(Boolean)
    const filtered = searchIndex.filter(({ site, text }) => {
      if (scope === 'favorites' && !favorites.has(site.id)) return false
      if (scope === 'info' && site.type !== 'info') return false
      if (scope === 'internal' && site.scope === 'external') return false
      if (scope === 'external' && site.scope === 'internal') return false
      return terms.every((term) => text.includes(term))
    })
    if (terms.length === 0) return filtered

    const rank = (name: string) => {
      if (name === searchText) return 0
      if (name.startsWith(searchText)) return 1
      if (terms.every((term) => name.includes(term))) return 2
      return 3
    }
    return filtered.sort((a, b) => rank(a.name) - rank(b.name))
  }, [favorites, scope, searchIndex, searchText])

  const activeIndex = Math.min(selectedIndex, matches.length - 1)
  const activeMatch = matches[activeIndex]

  const resetSelection = () => {
    setSelectedIndex(0)
    setAnnounceSelection(false)
    listRef.current?.parentElement?.scrollTo({ top: 0 })
  }

  const changeQuery = (value: string) => {
    onQueryChange(value)
    resetSelection()
  }

  const clearSearch = () => {
    changeQuery('')
    inputRef.current?.focus()
  }

  const executeSite = ({ site, command }: (typeof searchIndex)[number]) => {
    if (site.type === 'link' && site.url) {
      onVisit?.(site)
      window.open(site.url, '_blank', 'noopener,noreferrer')
      onClose()
      return
    }
    const copyText = command ?? site.host
    if (copyText) {
      onCopy(copyText, site.name)
      onClose()
    }
  }

  const handleSearchKeys = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || !activeMatch) return
    if (event.key === 'Enter') {
      event.preventDefault()
      if (event.shiftKey) onToggleFavorite(activeMatch.site.id)
      else executeSite(activeMatch)
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      const nextIndex = (activeIndex + step + matches.length) % matches.length
      setSelectedIndex(nextIndex)
      setAnnounceSelection(true)
      listRef.current?.children[nextIndex]?.scrollIntoView({ block: 'nearest' })
    }
  }

  const handleDialogKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
    if (event.key === 'Tab') {
      const focusable = event.currentTarget.querySelectorAll<HTMLElement>('input, button:not([disabled])')
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
  }

  const dialogInner = (
    <div className="palette-dialog-inner">
      <div className="palette-input-row">
        <span className="palette-input-icon">
          <IndexIcon size={16} />
        </span>
        <input
          ref={inputRef}
          className="palette-input"
          type="search"
          value={query}
          onChange={(event) => changeQuery(event.target.value)}
          onKeyDown={handleSearchKeys}
          aria-label="搜索服务"
          aria-controls={resultsId}
          aria-keyshortcuts="ArrowUp ArrowDown Enter Shift+Enter"
          placeholder="搜索名称、IP、端口或标签…"
          autoComplete="off"
          spellCheck={false}
        />
        {query && (
          <button type="button" className="palette-clear-btn" onClick={clearSearch}>
            清空
          </button>
        )}
        <button type="button" className="palette-close-btn" aria-label="关闭服务索引" title="关闭（Esc）" onClick={onClose}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      <div className="palette-filters" role="group" aria-label="快速筛选">
        {thumb && (
          <span
            className="palette-filter-thumb"
            style={{
              transform: `translate3d(${thumb.left}px, ${thumb.top}px, 0)`,
              width: `${thumb.width}px`,
              height: `${thumb.height}px`,
            }}
            aria-hidden="true"
          />
        )}
        {PALETTE_SCOPES.map((item) => (
          <button
            key={item.key}
            ref={(element) => { pillRefs.current[item.key] = element }}
            type="button"
            aria-pressed={scope === item.key}
            className={`palette-filter-pill${scope === item.key ? ' is-active' : ''}`}
            onClick={() => {
              setScope(item.key)
              resetSelection()
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="palette-results" id={resultsId}>
        {matches.length === 0 ? (
          <div className="palette-empty">
            <p>{sites.length === 0
              ? '当前没有可搜索的服务'
              : scope === 'favorites' && favorites.size === 0
                ? '点击服务旁的星标，即可加入收藏。'
                : '未找到匹配的服务。可以调整关键词或筛选条件。'}</p>
            {sites.length > 0 && (query || scope !== 'all') && (
              <button type="button" className="palette-clear-btn" onClick={() => {
                setScope('all')
                clearSearch()
              }}>
                显示全部服务
              </button>
            )}
          </div>
        ) : (
          <ul className="palette-list-inner" key={scope} ref={listRef} aria-label="匹配的服务">
            {matches.map((match, index) => {
              const { site, endpoint, command } = match
              const selected = index === activeIndex
              const favorite = favorites.has(site.id)
              const action = site.type === 'link' && site.url
                ? '打开'
                : command ? '复制命令' : site.host ? '复制地址' : null
              const selectItem = () => {
                setSelectedIndex(index)
                setAnnounceSelection(false)
              }
              return (
                <li
                  key={match.key}
                  className={`palette-item${selected ? ' is-selected' : ''}`}
                  onMouseMove={selectItem}
                  onFocus={selectItem}
                >
                  <button type="button" className="palette-item-action" disabled={!action} onClick={() => executeSite(match)}>
                    <span className="palette-item-left">
                      <span className="card-icon-box">
                        <ServiceIcon site={site} size={16} />
                      </span>
                      <span className="palette-item-text">
                        <span className="palette-item-name">{site.name}</span>
                        <span className="palette-item-sub">
                          {[site.category, site.description].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                    </span>
                    <span className="palette-item-right">
                      {endpoint && <span className="palette-item-host" title={endpoint}>{endpoint}</span>}
                      <span className="scope-pill">{action ?? '无入口'}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="palette-favorite-btn"
                    aria-pressed={favorite}
                    aria-label={`收藏 ${site.name}`}
                    title={favorite ? '取消收藏' : '加入收藏'}
                    onClick={() => {
                      if (scope === 'favorites') inputRef.current?.focus({ preventScroll: true })
                      onToggleFavorite(site.id)
                    }}
                  >
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" aria-hidden="true">
                      <path d="m12 3.5 2.65 5.4 5.95.86-4.3 4.18 1.02 5.91L12 17.08l-5.32 2.77 1.02-5.91-4.3-4.18 5.95-.86L12 3.5Z" />
                    </svg>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="palette-footer">
        <div className="palette-hints" aria-hidden="true">
          <span className="palette-hint"><kbd className="kbd-badge">↑</kbd><kbd className="kbd-badge">↓</kbd> 选择</span>
          <span className="palette-hint"><kbd className="kbd-badge">↵</kbd> 执行</span>
          <span className="palette-hint"><kbd className="kbd-badge">Shift</kbd><kbd className="kbd-badge">↵</kbd> 收藏</span>
        </div>
        <span role="status">共 {matches.length} 项匹配</span>
        <span className="palette-announcement" role="status">
          {announceSelection && activeMatch ? `当前选择：${activeMatch.site.name}` : ''}
        </span>
      </div>
    </div>
  )

  return (
    <div
      className="palette-backdrop"
      ref={backdropRef}
    >
      <div data-glass-skip="" className="palette-scrim" aria-hidden="true" onClick={onClose} />
      {uiStyle === 'glass' ? (
        <GlassCard
          optics={GLASS_POPOVER_OPTICS}
          data-glass-skip=""
          tint={0.64}
          blur={11}
          role="dialog"
          aria-modal="true"
          aria-label="服务索引"
          onKeyDown={handleDialogKeys}
          className="palette-dialog palette-glass-dialog rounded-[24px]"
        >
          {dialogInner}
        </GlassCard>
      ) : (
        <div
          className="palette-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="服务索引"
          onKeyDown={handleDialogKeys}
        >
          {dialogInner}
        </div>
      )}
    </div>
  )
}
