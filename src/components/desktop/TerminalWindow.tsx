import { useState } from 'react'
import { accessCommand } from '../../config'
import type { SiteMeta } from '../../types'

interface TerminalWindowProps {
  sites: SiteMeta[]
  onCopy: (text: string, label: string) => void
}

export function TerminalWindow({ sites, onCopy }: TerminalWindowProps) {
  const terminals = sites.filter((s) => s.type === 'info')
  const [logs, setLogs] = useState<string[]>([
    'homedock-zsh 5.9 (netbird-mesh) — ready.',
  ])

  const handleCopyCommand = (site: SiteMeta) => {
    const cmd = accessCommand(site) ?? site.host
    if (!cmd) return
    onCopy(cmd, site.name)
    const ts = new Date().toLocaleTimeString('zh-CN', { hour12: false })
    setLogs((prev) => [`[${ts}] copied → ${cmd}`, ...prev].slice(0, 6))
  }

  return (
    <div className="obsidian-term">
      <div className="term-banner">
        <span># 已编排 {terminals.length} 台 SSH / RDP 主机 — 点击行即可复制连接命令</span>
      </div>

      <div className="term-list">
        {terminals.map((site) => {
          const cmd = accessCommand(site) ?? site.host ?? ''
          return (
            <button
              key={site.id}
              type="button"
              className="term-row"
              onClick={() => handleCopyCommand(site)}
            >
              <div className="term-row-head">
                <span className="term-host-name">{site.name}</span>
                <span className="term-port-tag">{(site.ports ?? [])[0] ?? 'PORT'}</span>
              </div>
              <div className="term-row-cmd">
                <span className="term-prompt">❯</span>
                <code>{cmd}</code>
              </div>
              <div className="term-row-desc">{site.description}</div>
            </button>
          )
        })}
      </div>

      <div className="term-feed" aria-live="polite">
        {logs.map((entry, idx) => (
          <div className="term-feed-line" key={`${entry}-${idx}`}>
            {entry}
          </div>
        ))}
      </div>
    </div>
  )
}
