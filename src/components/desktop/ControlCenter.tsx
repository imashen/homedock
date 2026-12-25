import type { FilterMode, UiStyle, WindowId } from '../../types'
import { GLASS_POPOVER_OPTICS } from '../glassPresets'
import { IndexIcon } from '../IndexIcon'
import { GlassButton, GlassCard } from '../liquid-glass'
import { RangeSlider } from '../liquid-glass/controls/RangeSlider'
import { StyleIcon } from '../StyleIcon'

interface ControlCenterProps {
  uiStyle: UiStyle
  onToggleUiStyle: () => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  mode: FilterMode
  onModeChange: (m: FilterMode) => void
  visibleCount: number
  onlineCount: number
  finderOpen: boolean
  terminalOpen: boolean
  radarOpen: boolean
  reloading: boolean
  onReload: () => void
  onArrangeWindows: () => void
  onOpenWindow: (id: WindowId) => void
  onOpenPalette: () => void
  brightness: number
  onBrightnessChange: (v: number) => void
  onClose: () => void
}

const MODE_SUBTITLE: Record<FilterMode, string> = {
  all: '全部节点',
  internal: '仅内网',
  external: '仅外网',
}

const NEXT_MODE: Record<FilterMode, FilterMode> = {
  all: 'internal',
  internal: 'external',
  external: 'all',
}

export function ControlCenter({
  uiStyle,
  onToggleUiStyle,
  theme,
  onToggleTheme,
  mode,
  onModeChange,
  visibleCount,
  onlineCount,
  finderOpen,
  terminalOpen,
  radarOpen,
  reloading,
  onReload,
  onArrangeWindows,
  onOpenWindow,
  onOpenPalette,
  brightness,
  onBrightnessChange,
  onClose,
}: ControlCenterProps) {
  const pct = Math.round(((brightness - 65) / (115 - 65)) * 100)
  const isGlass = uiStyle === 'glass'

  const fireAndClose = (fn: () => void) => {
    fn()
    onClose()
  }

  const themeIcon =
    theme === 'light' ? (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    ) : (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    )

  const scopeIcon = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <path d="M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18" />
    </svg>
  )

  const arrangeIcon = (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="8" height="7" rx="1.5" />
      <rect x="13" y="4" width="8" height="16" rx="1.5" />
      <rect x="3" y="13" width="8" height="7" rx="1.5" />
    </svg>
  )

  const terminalIcon = (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="4 17 10 11 4 5" />
      <line x1="12" y1="19" x2="20" y2="19" />
    </svg>
  )

  const radarIcon = (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )

  const finderIcon = (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  )

  const statusBody = (
    <>
      <div className="cc-status-head">
        <span className="cc-status-dot" aria-hidden="true" />
        <span className="cc-status-kicker">NetBird Mesh</span>
      </div>
      <div className="cc-status-metric">
        <strong>{onlineCount}</strong>
        <span>/ {visibleCount} 在线</span>
      </div>
      <div className="cc-status-actions">
        <button
          type="button"
          className="cc-mini-btn"
          onClick={() => fireAndClose(() => onOpenWindow('radar'))}
          title="打开连通雷达"
          aria-label="打开连通雷达"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="8.5" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </button>
        <button
          type="button"
          className={`cc-mini-btn${reloading ? ' is-busy' : ''}`}
          onClick={onReload}
          disabled={reloading}
          title="重载服务配置"
          aria-label="重载服务配置"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <polyline points="21 3 21 9 15 9" />
          </svg>
        </button>
      </div>
    </>
  )

  if (isGlass) {
    return (
      <div
        className="control-center"
        role="dialog"
        aria-label="控制中心"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="cc-top-grid">
          <div className="cc-pill-stack">
            <GlassButton
              tint={0.28}
              size="lg"
              className="cc-glass-pill is-on w-full h-12 justify-start !px-2.5 !gap-2.5 text-left font-normal"
              onClick={onToggleUiStyle}
              aria-pressed={uiStyle === 'glass'}
            >
              <span className="cc-pill-badge" aria-hidden="true">
                <StyleIcon uiStyle={uiStyle} size={14} />
              </span>
              <span className="cc-pill-text">
                <span className="cc-pill-title">液态玻璃</span>
                <span className="cc-pill-sub">已开启</span>
              </span>
            </GlassButton>

            <GlassButton
              tint={0.28}
              size="lg"
              className={`cc-glass-pill${theme === 'dark' ? ' is-on' : ''} w-full h-12 justify-start !px-2.5 !gap-2.5 text-left font-normal`}
              onClick={onToggleTheme}
              aria-pressed={theme === 'dark'}
            >
              <span className="cc-pill-badge" aria-hidden="true">
                {themeIcon}
              </span>
              <span className="cc-pill-text">
                <span className="cc-pill-title">外观主题</span>
                <span className="cc-pill-sub">{theme === 'dark' ? '深色模式' : '浅色模式'}</span>
              </span>
            </GlassButton>

            <GlassButton
              tint={0.28}
              size="lg"
              className={`cc-glass-pill${mode !== 'all' ? ' is-on' : ''} w-full h-12 justify-start !px-2.5 !gap-2.5 text-left font-normal`}
              onClick={() => onModeChange(NEXT_MODE[mode])}
            >
              <span className="cc-pill-badge" aria-hidden="true">
                {scopeIcon}
              </span>
              <span className="cc-pill-text">
                <span className="cc-pill-title">访问范围</span>
                <span className="cc-pill-sub">{MODE_SUBTITLE[mode]}</span>
              </span>
            </GlassButton>
          </div>

          <div className="cc-right-col">
            <GlassCard
              tint={0.44}
              blur={7}
              optics={GLASS_POPOVER_OPTICS}
              className="cc-glass-status-card rounded-[22px] p-3 flex-1 flex flex-col justify-between"
            >
              {statusBody}
            </GlassCard>

            <div className="cc-circle-row">
              <GlassButton
                tint={0.28}
                size="lg"
                className="cc-glass-circle !p-0 w-12 h-12 rounded-full"
                onClick={() => fireAndClose(onArrangeWindows)}
                title="整理窗口"
                aria-label="整理窗口"
              >
                {arrangeIcon}
              </GlassButton>
              <GlassButton
                tint={0.28}
                size="lg"
                className="cc-glass-circle !p-0 w-12 h-12 rounded-full"
                onClick={() => fireAndClose(onOpenPalette)}
                title="服务索引 (⌘K)"
                aria-label="服务索引"
              >
                <IndexIcon size={17} />
              </GlassButton>
            </div>
          </div>
        </div>

        <div className="cc-mid-row">
          <GlassButton
            material={terminalOpen ? 'tinted' : 'clear'}
            tint={0.28}
            size="lg"
            className={`cc-glass-circle !p-0 w-12 h-12 rounded-full${terminalOpen ? ' bg-[#2580f5] text-white' : ''}`}
            onClick={() => fireAndClose(() => onOpenWindow('terminal'))}
            title="终端控制台"
            aria-label="终端控制台"
          >
            {terminalIcon}
          </GlassButton>

          <GlassButton
            material={radarOpen ? 'tinted' : 'clear'}
            tint={0.28}
            size="lg"
            className={`cc-glass-circle !p-0 w-12 h-12 rounded-full${radarOpen ? ' bg-[#2580f5] text-white' : ''}`}
            onClick={() => fireAndClose(() => onOpenWindow('radar'))}
            title="连通雷达"
            aria-label="连通雷达"
          >
            {radarIcon}
          </GlassButton>

          <GlassButton
            tint={0.28}
            size="lg"
            className={`cc-glass-pill cc-wide-pill${finderOpen ? ' is-on' : ''} w-full h-12 justify-start !px-2.5 !gap-2.5 text-left font-normal`}
            onClick={() => fireAndClose(() => onOpenWindow('finder'))}
          >
            <span className="cc-pill-badge" aria-hidden="true">
              {finderIcon}
            </span>
            <span className="cc-pill-text">
              <span className="cc-pill-title">服务中枢</span>
              <span className="cc-pill-sub">Finder · {visibleCount} 项</span>
            </span>
          </GlassButton>
        </div>

        <GlassCard
          tint={0.44}
          blur={7}
          optics={GLASS_POPOVER_OPTICS}
          className="cc-glass-slider-card rounded-[22px] px-3.5 py-2.5 flex flex-col gap-2"
        >
          <div className="cc-slider-head">
            <span>显示器亮度</span>
            <span className="cc-slider-val">{brightness}%</span>
          </div>
          <div className="cc-lg-slider-wrap">
            <RangeSlider
              value={brightness}
              onChange={onBrightnessChange}
              min={65}
              max={115}
              step={1}
              label=""
              showValue={false}
              size="sm"
              startIcon="sun"
              endIcon="sun"
              theme={theme}
              color={theme === 'dark' ? '#60a5fa' : '#2580f5'}
            />
          </div>
        </GlassCard>
      </div>
    )
  }

  return (
    <div
      className="control-center"
      role="dialog"
      aria-label="控制中心"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="cc-top-grid">
        <div className="cc-pill-stack">
          <button
            type="button"
            className="cc-pill"
            onClick={onToggleUiStyle}
            aria-pressed={false}
          >
            <span className="cc-pill-badge" aria-hidden="true">
              <StyleIcon uiStyle={uiStyle} size={14} />
            </span>
            <span className="cc-pill-text">
              <span className="cc-pill-title">经典纸感</span>
              <span className="cc-pill-sub">已切换</span>
            </span>
          </button>

          <button
            type="button"
            className={`cc-pill${theme === 'dark' ? ' is-on' : ''}`}
            onClick={onToggleTheme}
            aria-pressed={theme === 'dark'}
          >
            <span className="cc-pill-badge" aria-hidden="true">
              {themeIcon}
            </span>
            <span className="cc-pill-text">
              <span className="cc-pill-title">外观主题</span>
              <span className="cc-pill-sub">{theme === 'dark' ? '深色模式' : '浅色模式'}</span>
            </span>
          </button>

          <button
            type="button"
            className={`cc-pill${mode !== 'all' ? ' is-on' : ''}`}
            onClick={() => onModeChange(NEXT_MODE[mode])}
          >
            <span className="cc-pill-badge" aria-hidden="true">
              {scopeIcon}
            </span>
            <span className="cc-pill-text">
              <span className="cc-pill-title">访问范围</span>
              <span className="cc-pill-sub">{MODE_SUBTITLE[mode]}</span>
            </span>
          </button>
        </div>

        <div className="cc-right-col">
          <div className="cc-status-card">{statusBody}</div>

          <div className="cc-circle-row">
            <button
              type="button"
              className="cc-circle-btn"
              onClick={() => fireAndClose(onArrangeWindows)}
              title="整理窗口"
              aria-label="整理窗口"
            >
              {arrangeIcon}
            </button>
            <button
              type="button"
              className="cc-circle-btn"
              onClick={() => fireAndClose(onOpenPalette)}
              title="服务索引 (⌘K)"
              aria-label="服务索引"
            >
              <IndexIcon size={17} />
            </button>
          </div>
        </div>
      </div>

      <div className="cc-mid-row">
        <button
          type="button"
          className={`cc-circle-btn${terminalOpen ? ' is-active' : ''}`}
          onClick={() => fireAndClose(() => onOpenWindow('terminal'))}
          title="终端控制台"
          aria-label="终端控制台"
        >
          {terminalIcon}
        </button>

        <button
          type="button"
          className={`cc-circle-btn${radarOpen ? ' is-active' : ''}`}
          onClick={() => fireAndClose(() => onOpenWindow('radar'))}
          title="连通雷达"
          aria-label="连通雷达"
        >
          {radarIcon}
        </button>

        <button
          type="button"
          className={`cc-pill cc-wide-pill${finderOpen ? ' is-on' : ''}`}
          onClick={() => fireAndClose(() => onOpenWindow('finder'))}
        >
          <span className="cc-pill-badge" aria-hidden="true">
            {finderIcon}
          </span>
          <span className="cc-pill-text">
            <span className="cc-pill-title">服务中枢</span>
            <span className="cc-pill-sub">Finder · {visibleCount} 项</span>
          </span>
        </button>
      </div>

      <div className="cc-slider-card">
        <div className="cc-slider-head">
          <span>显示器亮度</span>
          <span className="cc-slider-val">{brightness}%</span>
        </div>
        <div className="cc-slider-track-wrap" style={{ '--cc-pct': `${pct}%` } as React.CSSProperties}>
          <svg className="cc-sun-sm" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 3v1.5M12 19.5V21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M3 12h1.5M19.5 12H21M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1" />
          </svg>
          <div className="cc-range-shell">
            <div className="cc-range-fill" aria-hidden="true" />
            <input
              type="range"
              className="cc-range"
              min={65}
              max={115}
              step={1}
              value={brightness}
              aria-label="显示器亮度"
              onChange={(e) => onBrightnessChange(Number(e.target.value))}
            />
          </div>
          <svg className="cc-sun-lg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4.5" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        </div>
      </div>
    </div>
  )
}
