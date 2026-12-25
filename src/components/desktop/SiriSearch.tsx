import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { UiStyle } from '../../types'
import { GLASS_POPOVER_OPTICS } from '../glassPresets'
import { GlassButton, GlassCard } from '../liquid-glass'

interface SiriSearchProps {
  uiStyle: UiStyle
  onClose: () => void
}

type EngineId = 'google' | 'bing' | 'ddg' | 'github'

interface SearchEngine {
  id: EngineId
  label: string
  url: string
  icon: ReactNode
}

const SEARCH_ENGINES: SearchEngine[] = [
  {
    id: 'google',
    label: 'Google',
    url: 'https://www.google.com/search?q=',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
    ),
  },
  {
    id: 'bing',
    label: 'Bing',
    url: 'https://www.bing.com/search?q=',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#008373"
          d="M5.5 2.5v16.1l4.3 2.7 8.7-5v-4.2l-6-2.2-1.8-4.5L5.5 2.5z"
        />
        <path
          fill="#00B294"
          d="M9.8 21.3l8.7-5v-4.2l-5.7 3.3-3 1.9v4z"
        />
      </svg>
    ),
  },
  {
    id: 'ddg',
    label: 'DuckDuckGo',
    url: 'https://duckduckgo.com/?q=',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="#DE5833" />
        <path
          d="M9.5 13.8c1.4 0 2.5-.9 2.5-2.1s-1.1-2.2-2.5-2.2c-1 0-1.9.6-2.2 1.5l-1.5-.3C6.3 9 7.8 7.8 9.6 7.8c2.4 0 4.3 1.7 4.3 3.9s-1.9 3.9-4.3 3.9c-.8 0-1.5-.2-2.1-.5l.6-1.4c.4.1.9.1 1.4.1z"
          fill="#FFFFFF"
        />
        <path
          d="M14.3 11.4c1.2-.3 2.5-.2 3.3.3.6.4.6 1 0 1.4-.8.5-2.1.6-3.3.3v-2z"
          fill="#FFC83D"
        />
      </svg>
    ),
  },
  {
    id: 'github',
    label: 'GitHub',
    url: 'https://github.com/search?q=',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.65 3.01 8.58 7.19 9.97.52.1.71-.23.71-.5v-1.76c-2.92.64-3.54-1.41-3.54-1.41-.48-1.22-1.17-1.54-1.17-1.54-.95-.65.07-.64.07-.64 1.06.07 1.61 1.08 1.61 1.08.94 1.61 2.46 1.15 3.06.88.1-.68.37-1.15.67-1.41-2.33-.27-4.78-1.17-4.78-5.19 0-1.15.41-2.08 1.08-2.82-.11-.26-.47-1.33.1-2.78 0 0 .88-.28 2.89 1.08a10 10 0 0 1 5.26 0c2-1.36 2.88-1.08 2.88-1.08.58 1.45.22 2.52.11 2.78.67.74 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.32.72.97.72 1.95v2.89c0 .28.19.61.72.5A10.51 10.51 0 0 0 22.5 12C22.5 6.2 17.8 1.5 12 1.5z" />
      </svg>
    ),
  },
]

const STORAGE_RECENT_KEY = 'hd-google-recent'
const STORAGE_ENGINE_KEY = 'hd-web-search-engine'
const QUICK_HINTS = ['Proxmox VE', 'Docker Compose', 'NetBird Docs']

function readEngine(): EngineId {
  try {
    const val = localStorage.getItem(STORAGE_ENGINE_KEY) as EngineId | null
    if (val && SEARCH_ENGINES.some((e) => e.id === val)) return val
  } catch {
    // ignore storage error
  }
  return 'google'
}

function readRecentQueries(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_RECENT_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string').slice(0, 4) : []
  } catch {
    return []
  }
}

function saveRecentQuery(q: string): string[] {
  const next = [q, ...readRecentQueries().filter((item) => item !== q)].slice(0, 4)
  try {
    localStorage.setItem(STORAGE_RECENT_KEY, JSON.stringify(next))
  } catch {
    // ignore storage failure
  }
  return next
}

export function SiriSearch({ uiStyle, onClose }: SiriSearchProps) {
  const [engineId, setEngineId] = useState<EngineId>(readEngine)
  const [engineOpen, setEngineOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [recent, setRecent] = useState<string[]>(readRecentQueries)
  const inputRef = useRef<HTMLInputElement>(null)

  const engine = SEARCH_ENGINES.find((e) => e.id === engineId) ?? SEARCH_ENGINES[0]

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const selectEngine = (id: EngineId) => {
    setEngineId(id)
    setEngineOpen(false)
    try {
      localStorage.setItem(STORAGE_ENGINE_KEY, id)
    } catch {
      // ignore storage error
    }
    inputRef.current?.focus()
  }

  const launchSearch = (rawTerm: string) => {
    const trimmed = rawTerm.trim()
    if (!trimmed) return
    setRecent(saveRecentQuery(trimmed))
    const url = `${engine.url}${encodeURIComponent(trimmed)}`
    window.open(url, '_blank', 'noopener,noreferrer')
    setQuery('')
    onClose()
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    launchSearch(query)
  }

  const chips = recent.length > 0 ? recent : QUICK_HINTS

  const formContent = (
    <>
      <button
        type="button"
        className={`siri-engine-btn${engineOpen ? ' is-open' : ''}`}
        onClick={() => setEngineOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={engineOpen}
        aria-label={`切换搜索引擎（当前 ${engine.label}）`}
        title="切换搜索引擎"
      >
        {engine.icon}
        <svg className="siri-engine-caret" width="9" height="9" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 4.5 6 7.5 9 4.5" />
        </svg>
      </button>

      <input
        ref={inputRef}
        type="text"
        className="siri-search-input"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={`使用 ${engine.label} 搜索网页…`}
        spellCheck={false}
      />

      <button
        type="submit"
        className="siri-submit-btn"
        disabled={!query.trim()}
        aria-label={`前往 ${engine.label} 搜索`}
        title={`在新窗口打开 ${engine.label} 搜索`}
      >
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      </button>
    </>
  )

  const engineOptions = SEARCH_ENGINES.map((item) => {
    const active = item.id === engine.id
    return (
      <button
        key={item.id}
        type="button"
        role="option"
        aria-selected={active}
        className={`siri-engine-option${active ? ' is-active' : ''}`}
        onClick={() => selectEngine(item.id)}
      >
        <span className="siri-engine-option-icon">{item.icon}</span>
        <span>{item.label}</span>
      </button>
    )
  })

  return (
    <div
      className="siri-search"
      role="dialog"
      aria-label="网页搜索"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {uiStyle === 'glass' ? (
        <GlassCard optics={GLASS_POPOVER_OPTICS} tint={0.44} blur={7} className="siri-glass-shell rounded-full">
          <form className="siri-search-form" onSubmit={handleSubmit}>
            {formContent}
          </form>
        </GlassCard>
      ) : (
        <form className="siri-search-shell" onSubmit={handleSubmit}>
          {formContent}
        </form>
      )}

      {engineOpen &&
        (uiStyle === 'glass' ? (
          <GlassCard
            optics={GLASS_POPOVER_OPTICS}
            tint={0.58}
            blur={10}
            className="siri-glass-menu rounded-[20px]"
            role="listbox"
            aria-label="选择搜索引擎"
          >
            {engineOptions}
          </GlassCard>
        ) : (
          <div
            className="siri-engine-menu"
            role="listbox"
            aria-label="选择搜索引擎"
          >
            {engineOptions}
          </div>
        ))}

      <div className="siri-search-footer">
        <div className="siri-chips">
          {chips.map((term) =>
            uiStyle === 'glass' ? (
              <GlassButton
                key={term}
                size="sm"
                tint={0.28}
                className="siri-glass-chip h-7 px-3 text-[11.5px] font-medium"
                onClick={() => launchSearch(term)}
              >
                {term}
              </GlassButton>
            ) : (
              <button
                key={term}
                type="button"
                className="siri-chip"
                onClick={() => launchSearch(term)}
              >
                {term}
              </button>
            ),
          )}
        </div>
        <span className="siri-hint">↵ 新窗口打开 {engine.label}</span>
      </div>
    </div>
  )
}
