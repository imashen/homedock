import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { accessCommand, formatEndpoint } from '../../config'
import type { FilterMode, Scope, SidebarFilter, SiteMeta, ViewMode } from '../../types'
import { ServiceIcon } from '../ServiceIcon'

const SCOPE_LABEL: Record<Scope, string> = {
  internal: '内网',
  external: '外网',
  both: '通用',
}

interface FinderWindowProps {
  sites: SiteMeta[]
  favoriteIds: string[]
  onToggleFavorite: (id: string) => void
  mode: FilterMode
  onModeChange: (m: FilterMode) => void
  sidebar: SidebarFilter
  onSidebarChange: (next: SidebarFilter) => void
  loading: boolean
  reloading: boolean
  error: string | null
  onReload: () => void
  onCopy: (text: string, label: string) => void
  onOpenTerminal: () => void
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0')
}

function FavoriteButton({
  site,
  favorite,
  onToggle,
}: {
  site: SiteMeta
  favorite: boolean
  onToggle: (id: string) => void
}) {
  return (
    <button
      type="button"
      className="finder-favorite-btn"
      aria-label={`收藏 ${site.name}`}
      aria-pressed={favorite}
      title={favorite ? '取消收藏' : '收藏服务'}
      onClick={() => onToggle(site.id)}
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill={favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
        <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z" />
      </svg>
    </button>
  )
}

export function FinderWindow({
  sites,
  favoriteIds,
  onToggleFavorite,
  mode,
  onModeChange,
  sidebar,
  onSidebarChange,
  loading,
  reloading,
  error,
  onReload,
  onCopy,
  onOpenTerminal,
}: FinderWindowProps) {
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      return localStorage.getItem('hd-finder-view') === 'list' ? 'list' : 'grid'
    } catch {
      return 'grid'
    }
  })
  const [localQuery, setLocalQuery] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const copyTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    try {
      localStorage.setItem('hd-finder-view', viewMode)
    } catch {
      // The view can still be changed for this session.
    }
  }, [viewMode])

  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  const favorites = useMemo(() => new Set(favoriteIds), [favoriteIds])

  const scopedSites = useMemo(() => {
    return sites.filter((s) => {
      if (mode === 'internal' && s.scope !== 'internal' && s.scope !== 'both') return false
      if (mode === 'external' && s.scope !== 'external' && s.scope !== 'both') return false
      return true
    })
  }, [sites, mode])

  const categories = useMemo(() => {
    const map = new Map<string, number>()
    for (const s of scopedSites) {
      map.set(s.category, (map.get(s.category) ?? 0) + 1)
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }))
  }, [scopedSites])

  useEffect(() => {
    if (sidebar.kind === 'category' && !categories.some((c) => c.name === sidebar.name)) {
      onSidebarChange({ kind: 'all' })
    }
  }, [categories, sidebar, onSidebarChange])

  const terminalCount = useMemo(
    () => scopedSites.filter((s) => s.type === 'info').length,
    [scopedSites],
  )

  const favoriteCount = useMemo(
    () => scopedSites.filter((site) => favorites.has(site.id)).length,
    [scopedSites, favorites],
  )

  const visibleSites = useMemo(() => {
    const q = localQuery.trim().toLowerCase()
    return scopedSites.filter((s) => {
      if (sidebar.kind === 'terminal' && s.type !== 'info') return false
      if (sidebar.kind === 'favorites' && !favorites.has(s.id)) return false
      if (sidebar.kind === 'category' && s.category !== sidebar.name) return false
      if (!q) return true
      return [
        s.name,
        s.description,
        s.category,
        s.url,
        s.host,
        s.command,
        ...(s.ports ?? []),
        ...(s.tags ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [scopedSites, sidebar, localQuery, favorites])

  const grouped = useMemo(() => {
    const map = new Map<string, SiteMeta[]>()
    for (const s of visibleSites) {
      if (!map.has(s.category)) map.set(s.category, [])
      map.get(s.category)!.push(s)
    }
    return Array.from(map.entries())
  }, [visibleSites])

  const activeTitle =
    sidebar.kind === 'all'
      ? mode === 'internal'
        ? '全部内网节点'
        : mode === 'external'
          ? '全部外网节点'
          : '全部服务节点'
      : sidebar.kind === 'terminal'
        ? 'SSH & RDP 终端'
        : sidebar.kind === 'favorites'
          ? '我的收藏'
          : sidebar.name

  const handleCardMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
  }

  const triggerCopy = (id: string, text: string, label: string) => {
    onCopy(text, label)
    setCopiedId(id)
    window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopiedId(null), 1400)
  }

  return (
    <div className="finder-layout">
      <aside className="finder-sidebar" aria-label="窗口侧边栏">
        <div className="sidebar-group">
          <div className="sidebar-label">个人空间</div>
          <button
            type="button"
            className={`sidebar-item${sidebar.kind === 'all' && mode === 'all' ? ' is-active' : ''}`}
            aria-pressed={sidebar.kind === 'all' && mode === 'all'}
            onClick={() => {
              onModeChange('all')
              onSidebarChange({ kind: 'all' })
            }}
          >
            <span>全部节点</span>
            <span className="sidebar-count">{padTwo(sites.length)}</span>
          </button>
          <button
            type="button"
            className={`sidebar-item${sidebar.kind === 'favorites' ? ' is-active' : ''}`}
            aria-pressed={sidebar.kind === 'favorites'}
            onClick={() => onSidebarChange({ kind: 'favorites' })}
          >
            <span>我的收藏</span>
            <span className="sidebar-count">{padTwo(favoriteCount)}</span>
          </button>
          <button
            type="button"
            className={`sidebar-item${mode === 'internal' && sidebar.kind === 'all' ? ' is-active' : ''}`}
            aria-pressed={sidebar.kind === 'all' && mode === 'internal'}
            onClick={() => {
              onModeChange('internal')
              onSidebarChange({ kind: 'all' })
            }}
          >
            <span>内网设施</span>
            <span className="sidebar-count">
              {padTwo(sites.filter((s) => s.scope === 'internal' || s.scope === 'both').length)}
            </span>
          </button>
          <button
            type="button"
            className={`sidebar-item${mode === 'external' && sidebar.kind === 'all' ? ' is-active' : ''}`}
            aria-pressed={sidebar.kind === 'all' && mode === 'external'}
            onClick={() => {
              onModeChange('external')
              onSidebarChange({ kind: 'all' })
            }}
          >
            <span>外网服务</span>
            <span className="sidebar-count">
              {padTwo(sites.filter((s) => s.scope === 'external' || s.scope === 'both').length)}
            </span>
          </button>
          {terminalCount > 0 && (
            <button
              type="button"
              className={`sidebar-item${sidebar.kind === 'terminal' ? ' is-active' : ''}`}
              aria-pressed={sidebar.kind === 'terminal'}
              onClick={() => onSidebarChange({ kind: 'terminal' })}
            >
              <span>终端 / 端口</span>
              <span className="sidebar-count">{padTwo(terminalCount)}</span>
            </button>
          )}
        </div>

        {categories.length > 0 && (
          <div className="sidebar-group">
            <div className="sidebar-label">服务分类</div>
            {categories.map((cat) => (
              <button
                key={cat.name}
                type="button"
                className={`sidebar-item${
                  sidebar.kind === 'category' && sidebar.name === cat.name ? ' is-active' : ''
                }`}
                aria-pressed={sidebar.kind === 'category' && sidebar.name === cat.name}
                onClick={() => onSidebarChange({ kind: 'category', name: cat.name })}
              >
                <span className="sidebar-item-text">{cat.name}</span>
                <span className="sidebar-count">{padTwo(cat.count)}</span>
              </button>
            ))}
          </div>
        )}
      </aside>

      <div className="finder-main">
        <div className="finder-toolbar">
          <div className="finder-heading-group">
            <h2 className="finder-heading">{activeTitle}</h2>
            <span className="finder-count-tag" aria-live="polite">{visibleSites.length} 项</span>
          </div>

          <div className="finder-tools">
            <div className="finder-search">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--ink-muted)" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                value={localQuery}
                onChange={(e) => setLocalQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setLocalQuery('')
                }}
                placeholder="窗内筛选…"
                aria-label="窗内筛选服务"
                spellCheck={false}
              />
              {localQuery && (
                <button
                  type="button"
                  className="finder-search-clear"
                  onClick={() => setLocalQuery('')}
                  aria-label="清空窗内筛选"
                >
                  ×
                </button>
              )}
            </div>

            <div className="view-toggle" role="group" aria-label="视图切换">
              <span
                className="view-toggle-thumb"
                style={{ transform: `translateX(${viewMode === 'list' ? 100 : 0}%)` }}
                aria-hidden="true"
              />
              <button
                type="button"
                className={`view-btn${viewMode === 'grid' ? ' is-active' : ''}`}
                onClick={() => setViewMode('grid')}
                title="网格视图"
                aria-label="网格视图"
                aria-pressed={viewMode === 'grid'}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                  <rect x="4" y="4" width="6.5" height="6.5" rx="1.2" />
                  <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2" />
                  <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
                  <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2" />
                </svg>
              </button>
              <button
                type="button"
                className={`view-btn${viewMode === 'list' ? ' is-active' : ''}`}
                onClick={() => setViewMode('list')}
                title="列表视图"
                aria-label="列表视图"
                aria-pressed={viewMode === 'list'}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        <div className="finder-scroll">
          {loading && <div className="finder-empty">正在读取配置…</div>}

          {!loading && error && (
            <div className="finder-empty">
              <p role="status">{error}</p>
              <button type="button" className="btn-primary" onClick={onReload} disabled={reloading}>
                {reloading ? '正在重载…' : '重试加载'}
              </button>
            </div>
          )}

          {!loading && !error && (
            <div
              className="finder-stage"
              key={`${mode}-${sidebar.kind}-${sidebar.kind === 'category' ? sidebar.name : ''}-${viewMode}`}
            >
              {visibleSites.length === 0 ? (
                <div className="finder-empty">
                  <p>
                    {sidebar.kind === 'favorites' && favoriteCount === 0 && mode === 'all'
                      ? '还没有收藏服务，点亮服务旁的星标即可添加。'
                      : '当前筛选下没有匹配的服务'}
                  </p>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      onModeChange('all')
                      onSidebarChange({ kind: 'all' })
                      setLocalQuery('')
                    }}
                  >
                    {sidebar.kind === 'favorites' && favoriteCount === 0 ? '浏览全部服务' : '重置筛选'}
                  </button>
                </div>
              ) : (
                grouped.map(([category, group]) => (
                  <section className="finder-section" key={category}>
                    <div className="finder-section-head">
                      <h3 className="finder-section-title">{category}</h3>
                      <span className="section-rule" aria-hidden="true" />
                      <span className="section-count">{group.length}</span>
                    </div>
                    <div className={viewMode === 'grid' ? 'finder-grid' : 'list-table'}>
                      {group.map((site, index) => {
                        const favoriteButton = (
                          <FavoriteButton
                            site={site}
                            favorite={favorites.has(site.id)}
                            onToggle={onToggleFavorite}
                          />
                        )
                        const actionProps = {
                          site,
                          copied: copiedId === site.id,
                          favoriteButton,
                          style: { '--i': index } as CSSProperties,
                          onCopy: (value: string) => triggerCopy(site.id, value, site.name),
                        }

                        return viewMode === 'grid' ? (
                          <FinderCard
                            key={site.id}
                            {...actionProps}
                            onMouseMove={handleCardMouseMove}
                            onOpenTerminal={onOpenTerminal}
                          />
                        ) : (
                          <FinderRow key={site.id} {...actionProps} />
                        )
                      })}
                    </div>
                  </section>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

interface FinderItemProps {
  site: SiteMeta
  copied: boolean
  favoriteButton: ReactNode
  style: CSSProperties
  onCopy: (value: string) => void
}

function CopyAddressButton({
  url,
  copied,
  onCopy,
}: {
  url: string
  copied: boolean
  onCopy: (value: string) => void
}) {
  return (
    <button
      type="button"
      className="card-copy-mini"
      title="复制地址"
      aria-label="复制地址"
      onClick={() => onCopy(url)}
    >
      {copied ? '✓' : '⎘'}
    </button>
  )
}

function FinderCard({
  site,
  copied,
  favoriteButton,
  style,
  onCopy,
  onMouseMove,
  onOpenTerminal,
}: FinderItemProps & {
  onMouseMove: (e: MouseEvent<HTMLDivElement>) => void
  onOpenTerminal: () => void
}) {
  const url = site.type === 'link' ? site.url : undefined
  const endpoint = formatEndpoint(site)
  const command = url ? null : accessCommand(site)
  const variant = url ? 'os-card-link' : 'os-card-info'

  return (
    <div
      className={`os-card ${variant}${site.status === 'closed' ? ' is-closed' : ''}`}
      style={style}
      onMouseMove={url ? onMouseMove : undefined}
    >
      <div className="os-card-top">
        <div className="os-card-id">
          <span className="card-icon-box">
            <ServiceIcon site={site} size={17} />
          </span>
          {url ? (
            <a className="os-card-name finder-service-link" href={url} target="_blank" rel="noopener noreferrer">
              {site.name}
            </a>
          ) : (
            <span className="os-card-name">{site.name}</span>
          )}
        </div>
        <div className="finder-card-actions">
          {url ? (
            site.status === 'closed' ? (
              <span className="status-badge is-closed">维护中</span>
            ) : site.status === 'unknown' ? (
              <span className="status-badge is-unknown">待确认</span>
            ) : (
              <span className="status-dot online" title="在线" />
            )
          ) : (
            <button
              type="button"
              className="terminal-tag terminal-open-link"
              onClick={onOpenTerminal}
              title="在终端台窗口打开"
            >
              {site.ports?.[0] ?? 'PORT'}
            </button>
          )}
          {favoriteButton}
        </div>
      </div>

      <p className="os-card-desc">{site.description}</p>

      {url ? (
        <div className="os-card-foot">
          <code className="card-endpoint" title={url}>{endpoint}</code>
          <div className="card-footer-right">
            <span className={`scope-pill${site.scope === 'internal' ? ' is-internal' : ''}`}>
              {SCOPE_LABEL[site.scope]}
            </span>
            <CopyAddressButton url={url} copied={copied} onCopy={onCopy} />
          </div>
        </div>
      ) : (
        <div className="terminal-cmd-bar">
          <code className="terminal-cmd-text">
            <span className="terminal-cmd-prefix">$</span>
            {command ?? endpoint}
          </code>
          {command && (
            <button
              type="button"
              className={`copy-cmd-btn${copied ? ' is-copied' : ''}`}
              onClick={() => onCopy(command)}
            >
              {copied ? '已复制' : '复制'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function FinderRow({ site, copied, favoriteButton, style, onCopy }: FinderItemProps) {
  const url = site.type === 'link' ? site.url : undefined
  const command = url ? null : accessCommand(site)

  return (
    <div
      className={`service-row${url ? ' service-row-link' : ''}${site.status === 'closed' ? ' is-closed' : ''}`}
      style={style}
    >
      <div className="row-primary">
        <span className="card-icon-box">
          <ServiceIcon site={site} size={15} />
        </span>
        {url ? (
          <a className="row-name finder-service-link" href={url} target="_blank" rel="noopener noreferrer">
            {site.name}
          </a>
        ) : (
          <span className="row-name">{site.name}</span>
        )}
      </div>
      <span className="row-desc">{site.description}</span>
      <code className="row-endpoint">{command ?? formatEndpoint(site)}</code>
      <div className="row-meta">
        {url ? (
          <span className={`scope-pill${site.scope === 'internal' ? ' is-internal' : ''}`}>
            {SCOPE_LABEL[site.scope]}
          </span>
        ) : (
          <span className="terminal-tag">{site.ports?.[0] ?? 'PORT'}</span>
        )}
      </div>
      <div className="row-action">
        {url && <CopyAddressButton url={url} copied={copied} onCopy={onCopy} />}
        {command && (
          <button
            type="button"
            className={`copy-cmd-btn${copied ? ' is-copied' : ''}`}
            onClick={() => onCopy(command)}
          >
            {copied ? '已复制' : '复制'}
          </button>
        )}
        {favoriteButton}
      </div>
    </div>
  )
}
