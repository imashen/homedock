import { useEffect, useMemo, useState } from 'react'
import { accessCommand, formatEndpoint } from '../../config'
import { useReachability, type ProbeResult } from '../../hooks/useReachability'
import type { DashboardMeta, FilterMode, Scope, SiteMeta, UiStyle } from '../../types'
import { GLASS_MOBILE_BAR_PROPS, GLASS_MOBILE_CARD_OPTICS } from '../glassPresets'
import { IndexIcon } from '../IndexIcon'
import { GlassButton, GlassCard, GlassLayer } from '../liquid-glass'
import { LiveClock } from '../LiveClock'
import { ServiceIcon } from '../ServiceIcon'
import { StyleIcon } from '../StyleIcon'

type MobileTab = 'home' | 'browse' | 'terminal' | 'system'

const SCOPE_OPTIONS: FilterMode[] = ['all', 'internal', 'external']
const TAB_ORDER: MobileTab[] = ['home', 'browse', 'terminal', 'system']

const SCOPE_LABEL: Record<Scope, string> = {
  internal: '内网',
  external: '外网',
  both: '通用',
}

const PROBE_TIME_FORMAT = new Intl.DateTimeFormat('zh-CN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

interface MobileOSProps {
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

function stateRank(res?: ProbeResult): number {
  if (!res) return 3
  if (res.state === 'up') return 0
  if (res.state === 'down') return 1
  if (res.state === 'blocked') return 2
  return 3
}

interface MobileServiceRowProps {
  site: SiteMeta
  detailed: boolean
  favorite: boolean
  onToggleFavorite: (id: string) => void
  onCopy: (text: string, label: string) => void
}

function MobileServiceRow({ site, detailed, favorite, onToggleFavorite, onCopy }: MobileServiceRowProps) {
  const url = site.type === 'link' ? site.url : undefined
  const endpoint = formatEndpoint(site)
  const command = url ? null : accessCommand(site)
  const copyValue = url || command || endpoint
  const content = (
    <>
      <span className="mob-row-icon">
        <ServiceIcon site={site} size={17} />
      </span>
      <span className="mob-row-body">
        <span className="mob-row-title">{site.name}</span>
        {detailed && site.description && <span className="mob-row-desc">{site.description}</span>}
        {(command || endpoint) && <span className="mob-row-sub">{command || endpoint}</span>}
      </span>
      {!detailed && url && (
        <span className={`scope-pill${site.scope === 'internal' ? ' is-internal' : ''}`}>
          {SCOPE_LABEL[site.scope]}
        </span>
      )}
    </>
  )

  return (
    <div className={`mob-detail-row${detailed ? '' : ' is-compact'}`}>
      {url ? (
        <a className="mob-detail-main" href={url} target="_blank" rel="noopener noreferrer">
          {content}
        </a>
      ) : !detailed && copyValue ? (
        <button type="button" className="mob-detail-main" onClick={() => onCopy(copyValue, site.name)}>
          {content}
          <span className="terminal-tag">复制</span>
        </button>
      ) : (
        <div className="mob-detail-main">{content}</div>
      )}
      {detailed && copyValue && (
        <button
          type="button"
          className="mob-copy-btn"
          onClick={() => onCopy(copyValue, site.name)}
          aria-label={`复制 ${site.name} ${command ? '命令' : '地址'}`}
        >
          复制
        </button>
      )}
      <button
        type="button"
        className="mob-favorite-btn"
        onClick={() => onToggleFavorite(site.id)}
        aria-pressed={favorite}
        aria-label={`收藏 ${site.name}`}
        title={`${favorite ? '取消收藏' : '收藏'} ${site.name}`}
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill={favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
          <path d="m12 3 2.7 5.6 6.2.9-4.5 4.4 1.1 6.1-5.5-2.9-5.5 2.9 1.1-6.1L3.1 9.5l6.2-.9L12 3Z" />
        </svg>
      </button>
    </div>
  )
}

export function MobileOS({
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
}: MobileOSProps) {
  const [tab, setTab] = useState<MobileTab>('home')
  const [selectedCat, setSelectedCat] = useState<string | null>(null)
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const reach = useReachability(sites)

  const favoriteLookup = useMemo(() => new Set(favoriteIds), [favoriteIds])
  const favoriteSites = useMemo(() => {
    const byId = new Map(sites.map((site) => [site.id, site]))
    return favoriteIds.flatMap((id) => {
      const site = byId.get(id)
      return site ? [site] : []
    })
  }, [favoriteIds, sites])

  const stats = useMemo(() => {
    const total = sites.length
    const online = sites.filter((s) => (s.status ?? 'online') === 'online').length
    const internal = sites.filter((s) => s.scope === 'internal' || s.scope === 'both').length
    const external = sites.filter((s) => s.scope === 'external' || s.scope === 'both').length
    return { total, online, internal, external }
  }, [sites])

  const quickLaunch = useMemo(() => {
    const pinned = sites.filter((s) => s.pinned && s.type === 'link' && s.url)
    if (pinned.length > 0) return pinned.slice(0, 8)
    return sites.filter((s) => s.type === 'link' && s.url).slice(0, 8)
  }, [sites])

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
    if (selectedCat !== null && !categories.some((c) => c.name === selectedCat)) {
      setSelectedCat(null)
    }
  }, [categories, selectedCat])

  const homeGroups = useMemo(() => {
    const map = new Map<string, SiteMeta[]>()
    for (const s of sites) {
      if (!map.has(s.category)) map.set(s.category, [])
      map.get(s.category)!.push(s)
    }
    return Array.from(map.entries())
  }, [sites])

  const browseGroups = useMemo(() => {
    const map = new Map<string, SiteMeta[]>()
    for (const s of scopedSites) {
      if (selectedCat !== null && s.category !== selectedCat) continue
      if (favoritesOnly && !favoriteLookup.has(s.id)) continue
      if (!map.has(s.category)) map.set(s.category, [])
      map.get(s.category)!.push(s)
    }
    return Array.from(map.entries())
  }, [scopedSites, selectedCat, favoritesOnly, favoriteLookup])

  const scopedFavoriteCount = scopedSites.filter((site) => favoriteLookup.has(site.id)).length

  const resetBrowseFilters = () => {
    onModeChange('all')
    setSelectedCat(null)
    setFavoritesOnly(false)
  }

  const changeTab = (next: MobileTab) => {
    if (tab === next) return
    setTab(next)
    window.scrollTo(0, 0)
  }

  const renderServices = (list: SiteMeta[], detailed = false) => (
    <div className="mob-inset-list">
      {list.map((site) => (
        <MobileServiceRow
          key={site.id}
          site={site}
          detailed={detailed}
          favorite={favoriteLookup.has(site.id)}
          onToggleFavorite={onToggleFavorite}
          onCopy={onCopy}
        />
      ))}
    </div>
  )

  const terminalSites = useMemo(() => sites.filter((s) => s.type === 'info'), [sites])

  const probeSummary = useMemo(() => {
    let up = 0
    let down = 0
    let blocked = 0
    let latencySum = 0
    for (const site of reach.targets) {
      const r = reach.results[site.id]
      if (!r) continue
      if (r.state === 'up') {
        up += 1
        latencySum += r.latency ?? 0
      } else if (r.state === 'down') {
        down += 1
      } else if (r.state === 'blocked') {
        blocked += 1
      }
    }
    const avgLatency = up > 0 ? Math.round(latencySum / up) : null
    return { up, down, blocked, avgLatency }
  }, [reach.targets, reach.results])

  const sortedProbeTargets = useMemo(() => {
    if (!reach.lastRun && !reach.running) return []
    return [...reach.targets].sort((a, b) => {
      const ra = reach.results[a.id]
      const rb = reach.results[b.id]
      const diff = stateRank(ra) - stateRank(rb)
      if (diff !== 0) return diff
      if (ra?.state === 'up' && rb?.state === 'up') {
        return (ra.latency ?? 0) - (rb.latency ?? 0)
      }
      return 0
    })
  }, [reach.targets, reach.results, reach.lastRun, reach.running])

  const scopeIdx = Math.max(0, SCOPE_OPTIONS.indexOf(mode))
  const tabIdx = Math.max(0, TAB_ORDER.indexOf(tab))

  return (
    <div className="mobile-os">
      <div className="glass-ambient" aria-hidden="true">
        <span className="glass-orb glass-orb-a" />
        <span className="glass-orb glass-orb-b" />
        <span className="glass-orb glass-orb-c" />
      </div>

      <header className="mob-header">
        <div className="mob-header-left">
          <span className="mob-brand-dot" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="12" y1="3.5" x2="12" y2="20.5" />
              <line x1="4.6" y1="7.75" x2="19.4" y2="16.25" />
              <line x1="19.4" y1="7.75" x2="4.6" y2="16.25" />
            </svg>
          </span>
          <div className="mob-brand-text">
            <div className="mob-title">{meta.title}</div>
            <div className="mob-subtitle">
              <LiveClock format="hm" /> · {stats.total} 个服务
            </div>
          </div>
        </div>

        <div className="mob-header-right">
          <button
            type="button"
            className={`mob-icon-btn${uiStyle === 'glass' ? ' is-glass-active' : ''}`}
            onClick={onToggleUiStyle}
            aria-pressed={uiStyle === 'glass'}
            title={uiStyle === 'glass' ? '切换至经典风格' : '切换至液态玻璃'}
            aria-label="切换界面风格"
          >
            <span key={uiStyle} className="theme-icon-swap">
              <StyleIcon uiStyle={uiStyle} size={14} />
            </span>
          </button>

          <button
            type="button"
            className={`mob-icon-btn mob-reload-btn${reloading ? ' is-reloading' : ''}`}
            onClick={onReload}
            disabled={loading || reloading}
            title={reloading ? '正在重新加载配置' : '重新加载配置'}
            aria-label={reloading ? '正在重新加载配置' : '重新加载配置'}
          >
            <span aria-hidden="true">↻</span>
          </button>

          <button
            type="button"
            className="mob-icon-btn"
            onClick={onToggleTheme}
            aria-label="切换主题"
          >
            <span key={theme} className="theme-icon-swap">
              {theme === 'light' ? '☾' : '☀'}
            </span>
          </button>
        </div>
      </header>

      {(tab === 'home' || tab === 'browse') && (
        <div className="mob-search-wrap">
          {uiStyle === 'glass' ? (
            <GlassButton
              tint={0.3}
              size="md"
              pull={false}
              onClick={onOpenPalette}
              className="mob-glass-search w-full h-10 !justify-start !px-3.5 rounded-full text-[13px] font-normal"
            >
              <IndexIcon size={15} />
              <span>检索服务索引：名称、IP 或端口…</span>
            </GlassButton>
          ) : (
            <button type="button" className="mob-search-pill" onClick={onOpenPalette}>
              <IndexIcon size={15} />
              <span>检索服务索引：名称、IP 或端口…</span>
            </button>
          )}
        </div>
      )}

      <main className="mob-main">
        {loading && <div className="mob-state-card" role="status">正在读取服务配置…</div>}

        {!loading && error && (
          <div className="mob-state-card">
            <p role="status">{error}</p>
            <button type="button" className="btn-primary" onClick={onReload} disabled={reloading}>
              {reloading ? '加载中…' : '重试加载'}
            </button>
          </div>
        )}

        {/* TAB 1: 主页 Launcher */}
        {!loading && !error && tab === 'home' && (
          <div className="mob-stack mob-tab-stage" key="tab-home">
            {(() => {
              const bentoHomeContent = (
                <>
                  <div>
                    <div className="mob-bento-clock">
                      <LiveClock format="time" />
                    </div>
                    <div className="mob-bento-date">
                      <LiveClock format="date" />
                    </div>
                  </div>

                  <div className="mob-bento-metrics">
                    <div>
                      <strong>{stats.total}</strong>
                      <span>节点</span>
                    </div>
                    <div>
                      <strong className="is-online">{stats.online}</strong>
                      <span>配置在线</span>
                    </div>
                    <div>
                      <strong>{stats.internal}</strong>
                      <span>内网</span>
                    </div>
                    <div>
                      <strong>{stats.external}</strong>
                      <span>外网</span>
                    </div>
                  </div>
                </>
              )
              return uiStyle === 'glass' ? (
                <GlassCard
                  tint={0.48}
                  blur={7}
                  optics={GLASS_MOBILE_CARD_OPTICS}
                  className="mob-bento-card mob-glass-card rounded-[20px]"
                  aria-label="状态概览"
                >
                  {bentoHomeContent}
                </GlassCard>
              ) : (
                <section className="mob-bento-card" aria-label="状态概览">
                  {bentoHomeContent}
                </section>
              )
            })()}

            {favoriteSites.length > 0 && (
              <section className="mob-section" aria-label="我的收藏">
                <div className="mob-section-head">
                  <h2>我的收藏</h2>
                  <span>{favoriteSites.length}</span>
                </div>
                {renderServices(favoriteSites)}
              </section>
            )}

            {recentSites.length > 0 && (
              <section className="mob-section" aria-label="最近访问">
                <div className="mob-section-head">
                  <h2>最近访问</h2>
                  <span>{recentSites.length}</span>
                </div>
                <div className="mob-recent-scroll">
                  {recentSites.map((site) => (
                    <a
                      key={site.id}
                      className="mob-recent-pill"
                      href={site.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ServiceIcon site={site} size={14} />
                      <span>{site.name}</span>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {quickLaunch.length > 0 && (
              <section className="mob-section">
                <div className="mob-section-head">
                  <h2>常用直达</h2>
                  <span>{quickLaunch.length}</span>
                </div>
                <div className="mob-squircle-grid">
                  {quickLaunch.map((site) => (
                    <a
                      key={site.id}
                      className="mob-squircle-item"
                      href={site.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span className="mob-squircle-icon">
                        <ServiceIcon site={site} size={22} />
                      </span>
                      <span className="mob-squircle-label">{site.name}</span>
                    </a>
                  ))}
                </div>
              </section>
            )}

            {homeGroups.map(([cat, list]) => (
              <section className="mob-section" key={cat}>
                <div className="mob-section-head">
                  <h2>{cat}</h2>
                  <span>{list.length}</span>
                </div>
                {renderServices(list)}
              </section>
            ))}
          </div>
        )}

        {/* TAB 2: 全部目录 */}
        {!loading && !error && tab === 'browse' && (
          <div className="mob-stack mob-tab-stage" key="tab-browse">
            <div className="mob-filter-panel">
              <div className="scope-control" role="group" aria-label="网络范围">
                <span
                  className="scope-thumb"
                  style={{ transform: `translateX(${scopeIdx * 100}%)` }}
                  aria-hidden="true"
                />
                {SCOPE_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    className={`scope-btn${mode === m ? ' is-active' : ''}`}
                    onClick={() => onModeChange(m)}
                  >
                    {m === 'all' ? '全部' : m === 'internal' ? '内网' : '外网'}
                  </button>
                ))}
              </div>

              <div className="mob-cat-scroll" role="group" aria-label="服务筛选">
                <button
                  type="button"
                  className={`mob-cat-chip${favoritesOnly ? ' is-active' : ''}`}
                  aria-pressed={favoritesOnly}
                  onClick={() => setFavoritesOnly((active) => !active)}
                >
                  收藏 ({scopedFavoriteCount})
                </button>
                <button
                  type="button"
                  className={`mob-cat-chip${selectedCat === null ? ' is-active' : ''}`}
                  aria-pressed={selectedCat === null}
                  onClick={() => setSelectedCat(null)}
                >
                  全部分类
                </button>
                {categories.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    className={`mob-cat-chip${selectedCat === c.name ? ' is-active' : ''}`}
                    aria-pressed={selectedCat === c.name}
                    onClick={() => setSelectedCat(c.name)}
                  >
                    {c.name} ({c.count})
                  </button>
                ))}
              </div>
            </div>

            <div className="mob-stack mob-browse-stage" key={JSON.stringify([mode, selectedCat, favoritesOnly])}>
              {browseGroups.length === 0 ? (
                <div className="mob-state-card">
                  <p>
                    {favoritesOnly && favoriteSites.length === 0
                      ? '还没有收藏。点服务旁的星标即可添加。'
                      : '当前筛选条件下没有可见服务。'}
                  </p>
                  <button type="button" className="btn-primary" onClick={resetBrowseFilters}>
                    查看全部服务
                  </button>
                </div>
              ) : (
                browseGroups.map(([cat, list]) => (
                  <section className="mob-section" key={cat}>
                    <div className="mob-section-head">
                      <h2>{cat}</h2>
                      <span>{list.length}</span>
                    </div>
                    {renderServices(list, true)}
                  </section>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: 移动端 Obsidian 终端台 */}
        {!loading && !error && tab === 'terminal' && (
          <div className="mob-stack mob-tab-stage" key="tab-terminal">
            {terminalSites.length === 0 && (
              <div className="mob-state-card">当前配置中没有终端节点。</div>
            )}
            {terminalSites.map((site) => {
              const command = accessCommand(site)
              const copyValue = command || site.host
              return (
                <div key={site.id} className="mob-term-card">
                  <div className="mob-term-head">
                    <strong>{site.name}</strong>
                    {site.ports?.[0] && <span className="term-port-tag">{site.ports[0]}</span>}
                  </div>
                  {site.description && <p className="mob-term-desc">{site.description}</p>}
                  {copyValue && (
                    <button
                      type="button"
                      className="mob-term-cmd-btn"
                      onClick={() => onCopy(copyValue, site.name)}
                    >
                      <span>
                        {command && <em className="term-prompt" aria-hidden="true">$ </em>}
                        {copyValue}
                      </span>
                      <span className="mob-term-copy-pill">{command ? '复制命令' : '复制地址'}</span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* TAB 4: 系统信息与连通检测 */}
        {!loading && !error && tab === 'system' && (
          <div className="mob-stack mob-tab-stage" key="tab-system">
            {uiStyle === 'glass' ? (
              <GlassCard
                tint={0.48}
                blur={7}
                optics={GLASS_MOBILE_CARD_OPTICS}
                className="mob-bento-card mob-glass-card rounded-[20px]"
              >
                <div className="mob-section-head">
                  <h2>HomeDock OS</h2>
                  <span className="mob-sec-badge is-authed">纯静态部署</span>
                </div>
                <p className="mob-vault-desc">{meta.description}</p>
              </GlassCard>
            ) : (
              <section className="mob-bento-card">
                <div className="mob-section-head">
                  <h2>HomeDock OS</h2>
                  <span className="mob-sec-badge is-authed">纯静态部署</span>
                </div>
                <p className="mob-vault-desc">{meta.description}</p>
              </section>
            )}

            {(() => {
              const probeCardBody = (
                <>
                  <div className="mob-section-head">
                    <h2>连通检测</h2>
                    <button
                      type="button"
                      className="mob-probe-btn"
                      onClick={reach.run}
                      disabled={reach.running || reach.targets.length === 0}
                    >
                      {reach.running ? '检测中…' : reach.lastRun ? '重新检测' : '开始检测'}
                    </button>
                  </div>

                  <p className="mob-probe-status" role="status">
                    {reach.targets.length === 0
                      ? '当前没有可检测的服务。'
                      : reach.running
                        ? '正在检测服务连通性…'
                        : reach.lastRun
                          ? `上次检测 ${PROBE_TIME_FORMAT.format(reach.lastRun)}`
                          : `${reach.targets.length} 个网页服务等待手动检测。`}
                  </p>

                  {(reach.running || reach.lastRun) && (
                    <div className="mob-probe-summary">
                      <span>可达 <strong className="is-up">{probeSummary.up}</strong></span>
                      <span>不可达 <strong className="is-down">{probeSummary.down}</strong></span>
                      <span>已拦截 <strong>{probeSummary.blocked}</strong></span>
                      <span>
                        平均延迟{' '}
                        <strong>{probeSummary.avgLatency !== null ? `${probeSummary.avgLatency}ms` : '—'}</strong>
                      </span>
                    </div>
                  )}

                  {sortedProbeTargets.length > 0 && (
                    <div className="mob-probe-list">
                      {sortedProbeTargets.map((site) => {
                        const res = reach.results[site.id]
                        const state = res?.state ?? 'pending'
                        const latency = res?.latency ?? 0
                        const scale = Math.min(latency, 1500) / 1500
                        return (
                          <a
                            key={site.id}
                            className="radar-row"
                            href={site.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <span className="radar-row-id">
                              <span className="radar-row-icon">
                                <ServiceIcon site={site} size={14} />
                              </span>
                              <span className="radar-row-name">{site.name}</span>
                            </span>

                            <span className="radar-row-state">
                              {state === 'up' && (
                                <>
                                  <span className="radar-latency">{latency}ms</span>
                                  <span className="radar-bar-track" aria-hidden="true">
                                    <span
                                      className="radar-bar"
                                      style={{ transform: `scaleX(${Math.max(0.06, scale)})` }}
                                    />
                                  </span>
                                </>
                              )}
                              {state === 'down' && <span className="radar-badge is-down">不可达</span>}
                              {state === 'blocked' && (
                                <span className="radar-badge is-blocked">混合内容</span>
                              )}
                              {state === 'pending' && (
                                <span className="radar-pending-dot" aria-label="探测中" />
                              )}
                            </span>
                          </a>
                        )
                      })}
                    </div>
                  )}

                  <p className="mob-probe-disclaimer">
                    自签名证书的 HTTPS 服务、公网页面访问内网地址都可能被浏览器拦截，显示为不可达；SSH/RDP 端口无法从浏览器探测。
                  </p>
                </>
              )
              return uiStyle === 'glass' ? (
                <GlassCard
                  tint={0.48}
                  blur={7}
                  optics={GLASS_MOBILE_CARD_OPTICS}
                  className="mob-bento-card mob-glass-card mob-probe-card rounded-[20px]"
                  aria-label="连通检测"
                >
                  {probeCardBody}
                </GlassCard>
              ) : (
                <section className="mob-bento-card mob-probe-card" aria-label="连通检测">
                  {probeCardBody}
                </section>
              )
            })()}

            <section className="mob-inset-list">
              <button type="button" className="mob-list-row" onClick={onReload} disabled={reloading}>
                <span className="mob-row-body">
                  <span className="mob-row-title">
                    {reloading ? '正在同步配置…' : '重新加载 YAML 配置'}
                  </span>
                  <span className="mob-row-sub">config/sites.yaml · 修改后刷新即可生效</span>
                </span>
                <span className="mob-row-arrow">↻</span>
              </button>

              <button type="button" className="mob-list-row" onClick={onToggleUiStyle}>
                <span className="mob-row-body">
                  <span className="mob-row-title">界面风格</span>
                  <span className="mob-row-sub">
                    当前：{uiStyle === 'glass' ? 'macOS 液态玻璃' : '经典纸感'}
                  </span>
                </span>
                <span className="mob-row-arrow">✦</span>
              </button>

              <button type="button" className="mob-list-row" onClick={onToggleTheme}>
                <span className="mob-row-body">
                  <span className="mob-row-title">外观模式</span>
                  <span className="mob-row-sub">当前：{theme === 'light' ? '暖纸浅色' : '黑曜石深色'}</span>
                </span>
                <span className="mob-row-arrow">{theme === 'light' ? '☾' : '☀'}</span>
              </button>

              {meta.repo && (
                <a
                  className="mob-list-row"
                  href={meta.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="mob-row-body">
                    <span className="mob-row-title">GitHub 项目仓库</span>
                    <span className="mob-row-sub">{meta.repo}</span>
                  </span>
                  <span className="mob-row-arrow">↗</span>
                </a>
              )}

              {meta.icp && (
                <a
                  className="mob-list-row"
                  href="https://beian.miit.gov.cn/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="mob-row-body">
                    <span className="mob-row-title">备案信息</span>
                    <span className="mob-row-sub">{meta.icp}</span>
                  </span>
                  <span className="mob-row-arrow">↗</span>
                </a>
              )}
            </section>
          </div>
        )}
      </main>

      <nav
        data-glass-host={uiStyle === 'glass' ? '' : undefined}
        className="mob-tabbar"
        aria-label="底部导航"
      >
        {uiStyle === 'glass' && <GlassLayer {...GLASS_MOBILE_BAR_PROPS} />}
        <span
          className="mob-tab-indicator"
          style={{ transform: `translateX(${tabIdx * 100}%)` }}
          aria-hidden="true"
        />

        <button
          type="button"
          className={`mob-tab-btn${tab === 'home' ? ' is-active' : ''}`}
          aria-current={tab === 'home' ? 'page' : undefined}
          onClick={() => changeTab('home')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 20v-9.5z" />
          </svg>
          <span>主页</span>
        </button>

        <button
          type="button"
          className={`mob-tab-btn${tab === 'browse' ? ' is-active' : ''}`}
          aria-current={tab === 'browse' ? 'page' : undefined}
          onClick={() => changeTab('browse')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
            <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
            <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
            <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
          </svg>
          <span>全部</span>
        </button>

        <button
          type="button"
          className={`mob-tab-btn${tab === 'terminal' ? ' is-active' : ''}`}
          aria-current={tab === 'terminal' ? 'page' : undefined}
          onClick={() => changeTab('terminal')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
            <path d="m7.2 8.6 3.2 2.2-3.2 2.2" />
            <path d="M11.8 14h4.2" strokeOpacity="0.55" />
          </svg>
          <span>终端</span>
        </button>

        <button
          type="button"
          className={`mob-tab-btn${tab === 'system' ? ' is-active' : ''}`}
          aria-current={tab === 'system' ? 'page' : undefined}
          onClick={() => changeTab('system')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
          </svg>
          <span>系统</span>
        </button>
      </nav>
    </div>
  )
}
