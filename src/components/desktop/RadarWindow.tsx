import { useMemo } from 'react'
import type { ProbeResult, useReachability } from '../../hooks/useReachability'
import type { SiteMeta } from '../../types'
import { ServiceIcon } from '../ServiceIcon'

interface RadarWindowProps {
  reach: ReturnType<typeof useReachability>
  recentSites: SiteMeta[]
}

function stateRank(res?: ProbeResult): number {
  if (!res) return 3
  if (res.state === 'up') return 0
  if (res.state === 'down') return 1
  if (res.state === 'blocked') return 2
  return 3
}

export function RadarWindow({ reach, recentSites }: RadarWindowProps) {
  const { targets, results, running, lastRun, run } = reach

  const summary = useMemo(() => {
    let up = 0
    let down = 0
    let latencySum = 0
    for (const site of targets) {
      const r = results[site.id]
      if (!r) continue
      if (r.state === 'up') {
        up += 1
        latencySum += r.latency ?? 0
      } else if (r.state === 'down') {
        down += 1
      }
    }
    const avgLatency = up > 0 ? Math.round(latencySum / up) : null
    return { up, down, avgLatency }
  }, [targets, results])

  const sortedTargets = useMemo(() => {
    return [...targets].sort((a, b) => {
      const ra = results[a.id]
      const rb = results[b.id]
      const diff = stateRank(ra) - stateRank(rb)
      if (diff !== 0) return diff
      if (ra?.state === 'up' && rb?.state === 'up') {
        return (ra.latency ?? 0) - (rb.latency ?? 0)
      }
      return 0
    })
  }, [targets, results])

  const dots = useMemo(() => {
    const n = targets.length
    if (n === 0) return []
    return targets
      .map((site, i) => {
        const res = results[site.id]
        if (!res || res.state === 'pending' || res.state === 'blocked') return null
        const angle = (i / n) * Math.PI * 2 - Math.PI / 2
        const r =
          res.state === 'up'
            ? 18 + (Math.min(res.latency ?? 0, 1500) / 1500) * 68
            : 90
        const cx = 100 + Math.cos(angle) * r
        const cy = 100 + Math.sin(angle) * r
        return {
          key: `${site.id}-${res.state}`,
          cx,
          cy,
          state: res.state,
          title:
            res.state === 'up'
              ? `${site.name} · ${res.latency}ms`
              : `${site.name} · 不可达`,
        }
      })
      .filter((d): d is NonNullable<typeof d> => Boolean(d))
  }, [targets, results])

  const lastRunText = lastRun
    ? `上次探测 ${lastRun.toLocaleTimeString('zh-CN', { hour12: false })}`
    : '尚未探测'

  return (
    <div className={`radar-body${running ? ' is-scanning' : ''}`}>
      <section className="radar-card" aria-label="实时探测雷达">
        <svg className="radar-svg" viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="30" fill="none" stroke="var(--border)" strokeWidth="1" />
          <circle cx="100" cy="100" r="58" fill="none" stroke="var(--border)" strokeWidth="1" />
          <circle cx="100" cy="100" r="86" fill="none" stroke="var(--border)" strokeWidth="1" />
          <line x1="10" y1="100" x2="190" y2="100" stroke="var(--border)" strokeWidth="0.9" />
          <line x1="100" y1="10" x2="100" y2="190" stroke="var(--border)" strokeWidth="0.9" />

          <g className="radar-sweep">
            <path
              d="M100 100 L100 14 A86 86 0 0 1 160.8 39.2 Z"
              fill="var(--accent)"
              fillOpacity="0.14"
            />
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="14"
              stroke="var(--accent)"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
          </g>

          <circle cx="100" cy="100" r="2.6" fill="var(--accent)" />

          {dots.map((dot) => (
            <circle
              key={dot.key}
              className="radar-dot"
              cx={dot.cx}
              cy={dot.cy}
              r="3.2"
              fill={dot.state === 'up' ? 'var(--status-online)' : 'var(--status-closed)'}
            >
              <title>{dot.title}</title>
            </circle>
          ))}
        </svg>

        <div className="radar-summary">
          <div className="radar-stats">
            <div className="radar-stat">
              <strong className="is-up">{summary.up}</strong>
              <span>可达</span>
            </div>
            <div className="radar-stat">
              <strong className="is-down">{summary.down}</strong>
              <span>不可达</span>
            </div>
            <div className="radar-stat">
              <strong>{summary.avgLatency !== null ? `${summary.avgLatency}ms` : '—'}</strong>
              <span>平均延迟</span>
            </div>
          </div>

          <div className="radar-meta-line">{lastRunText}</div>

          <button
            type="button"
            className="radar-probe-btn"
            onClick={run}
            disabled={running || targets.length === 0}
          >
            {running ? '探测中…' : '重新探测'}
          </button>
        </div>
      </section>

      <section className="radar-list" aria-label="服务连通详情">
        {sortedTargets.map((site) => {
          const res = results[site.id]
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
                {state === 'blocked' && <span className="radar-badge is-blocked">混合内容</span>}
                {state === 'pending' && <span className="radar-pending-dot" aria-label="探测中" />}
              </span>
            </a>
          )
        })}
      </section>

      <section className="radar-recent" aria-label="最近访问">
        <div className="radar-recent-head">最近访问</div>
        {recentSites.length === 0 ? (
          <div className="radar-recent-empty">打开过的服务会出现在这里</div>
        ) : (
          <div className="radar-recent-pills">
            {recentSites.map((site) => (
              <a
                key={site.id}
                className="radar-recent-pill"
                href={site.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ServiceIcon site={site} size={13} />
                <span>{site.name}</span>
              </a>
            ))}
          </div>
        )}
      </section>

      <p className="radar-disclaimer">
        自签名证书的 HTTPS 服务、公网页面访问内网地址都可能被浏览器拦截，显示为不可达；SSH/RDP 端口无法从浏览器探测。
      </p>
    </div>
  )
}
