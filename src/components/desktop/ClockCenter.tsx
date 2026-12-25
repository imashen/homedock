import { useEffect, useMemo, useState } from 'react'
import type { UiStyle } from '../../types'
import { GLASS_POPOVER_OPTICS } from '../glassPresets'
import { GlassCard } from '../liquid-glass'

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

const WORLD_CITIES = [
  { label: 'UTC', timeZone: 'UTC' },
  { label: '瑞士', timeZone: 'Europe/Zurich' },
  { label: '芬兰', timeZone: 'Europe/Helsinki' },
]

function formatLunar(d: Date): string {
  try {
    const parts = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      month: 'long',
      day: 'numeric',
    }).formatToParts(d)
    const month = parts.find((p) => p.type === 'month')?.value ?? ''
    const day = parts.find((p) => p.type === 'day')?.value ?? ''
    if (month && day) return `农历 ${month}${day}`
    const fallback = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {
      month: 'long',
      day: 'numeric',
    })
      .format(d)
      .replace(/^\d+年?/, '')
    return fallback ? `农历 ${fallback}` : ''
  } catch {
    return ''
  }
}

function getDayOfYear(d: Date): number {
  const start = new Date(d.getFullYear(), 0, 1)
  return Math.floor((d.getTime() - start.getTime()) / 86400000) + 1
}

function getTotalDaysInYear(year: number): number {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  return isLeap ? 366 : 365
}

function getIsoWeek(d: Date): number {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

function formatTimezone(d: Date): string {
  const offsetMin = -d.getTimezoneOffset()
  const sign = offsetMin >= 0 ? '+' : '-'
  const abs = Math.abs(offsetMin)
  const hh = Math.floor(abs / 60)
  const mm = abs % 60
  const utcStr = mm === 0 ? `UTC${sign}${hh}` : `UTC${sign}${hh}:${String(mm).padStart(2, '0')}`
  const tzName = Intl.DateTimeFormat().resolvedOptions().timeZone
  return tzName ? `${tzName} · ${utcStr}` : utcStr
}

function formatWorldTime(d: Date, timeZone: string): { time: string; rel: string } {
  try {
    const time = new Intl.DateTimeFormat('zh-CN', {
      timeZone,
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    }).format(d)

    const localKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const targetKey = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d)

    const rel = targetKey === localKey ? '今天' : targetKey > localKey ? '明天' : '昨天'
    return { time, rel }
  } catch {
    return { time: '--:--', rel: '' }
  }
}

interface CalendarCell {
  key: string
  day: number
  outside: boolean
  isToday: boolean
}

function buildMonthGrid(year: number, month: number, today: Date): CalendarCell[] {
  const firstDay = new Date(year, month, 1)
  const startWeekday = firstDay.getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const prevMonthDays = new Date(year, month, 0).getDate()

  const todayY = today.getFullYear()
  const todayM = today.getMonth()
  const todayD = today.getDate()

  const cells: CalendarCell[] = []
  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = prevMonthDays - i
    cells.push({ key: `p-${d}`, day: d, outside: true, isToday: false })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({
      key: `c-${d}`,
      day: d,
      outside: false,
      isToday: year === todayY && month === todayM && d === todayD,
    })
  }
  const trailing = (7 - (cells.length % 7)) % 7
  for (let d = 1; d <= trailing; d++) {
    cells.push({ key: `n-${d}`, day: d, outside: true, isToday: false })
  }
  return cells
}

export function ClockCenter({ uiStyle }: { uiStyle: UiStyle }) {
  const [now, setNow] = useState(() => new Date())
  const [viewMonth, setViewMonth] = useState(() => ({
    year: now.getFullYear(),
    month: now.getMonth(),
  }))

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const timeStr = now.toLocaleTimeString('zh-CN', { hour12: false })
  const fullDate = now.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
  const lunarStr = useMemo(
    () => formatLunar(now),
    [now.getFullYear(), now.getMonth(), now.getDate()],
  )
  const weekNum = getIsoWeek(now)
  const dayOfYear = getDayOfYear(now)
  const totalDays = getTotalDaysInYear(now.getFullYear())
  const yearPct = Math.min(100, Math.max(1, Math.round((dayOfYear / totalDays) * 100)))
  const tzStr = formatTimezone(now)

  const cells = useMemo(
    () => buildMonthGrid(viewMonth.year, viewMonth.month, now),
    [viewMonth.year, viewMonth.month, now.getFullYear(), now.getMonth(), now.getDate()],
  )

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1)
      return { year: next.getFullYear(), month: next.getMonth() }
    })
  }

  const jumpToday = () => {
    setViewMonth({ year: now.getFullYear(), month: now.getMonth() })
  }

  const isViewingCurrentMonth =
    viewMonth.year === now.getFullYear() && viewMonth.month === now.getMonth()

  const heroBody = (
    <>
      <div className="clk-hero-top">
        <div className="clk-time-large">{timeStr}</div>
        {lunarStr && <span className="clk-lunar-pill">{lunarStr}</span>}
      </div>
      <div className="clk-date-full">{fullDate}</div>
      <div className="clk-meta-row">
        <span>{tzStr}</span>
        <span>第 {weekNum} 周 · {dayOfYear}/{totalDays} 天 ({yearPct}%)</span>
      </div>
      <div className="clk-progress-track" aria-hidden="true">
        <div className="clk-progress-fill" style={{ width: `${yearPct}%` }} />
      </div>
    </>
  )

  const calendarBody = (
    <>
      <div className="clk-cal-head">
        <span className="clk-cal-title">
          {viewMonth.year}年 {viewMonth.month + 1}月
        </span>
        <div className="clk-cal-nav">
          <button
            type="button"
            className="clk-nav-btn"
            onClick={() => shiftMonth(-1)}
            aria-label="上个月"
            title="上个月"
          >
            ‹
          </button>
          <button
            type="button"
            className={`clk-today-btn${isViewingCurrentMonth ? ' is-current' : ''}`}
            onClick={jumpToday}
          >
            今天
          </button>
          <button
            type="button"
            className="clk-nav-btn"
            onClick={() => shiftMonth(1)}
            aria-label="下个月"
            title="下个月"
          >
            ›
          </button>
        </div>
      </div>

      <div className="clk-cal-weekdays">
        {WEEKDAYS.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      <div className="clk-cal-grid">
        {cells.map((cell) => (
          <span
            key={cell.key}
            className={`clk-cal-day${cell.outside ? ' is-outside' : ''}${cell.isToday ? ' is-today' : ''}`}
          >
            {cell.day}
          </span>
        ))}
      </div>
    </>
  )

  const worldBody = WORLD_CITIES.map((city) => {
    const info = formatWorldTime(now, city.timeZone)
    return (
      <div key={city.timeZone} className="clk-world-item">
        <div className="clk-world-city">{city.label}</div>
        <div className="clk-world-time">{info.time}</div>
        <div className="clk-world-rel">{info.rel}</div>
      </div>
    )
  })

  return (
    <div
      className="clock-center"
      role="dialog"
      aria-label="日期与时间"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {uiStyle === 'glass' ? (
        <>
          <GlassCard tint={0.48} blur={8} optics={GLASS_POPOVER_OPTICS} className="clk-glass-card clk-hero-card rounded-[22px] p-3">
            {heroBody}
          </GlassCard>
          <GlassCard tint={0.48} blur={8} optics={GLASS_POPOVER_OPTICS} className="clk-glass-card clk-calendar-card rounded-[22px] p-3">
            {calendarBody}
          </GlassCard>
          <GlassCard tint={0.48} blur={8} optics={GLASS_POPOVER_OPTICS} className="clk-glass-card clk-world-card rounded-[22px] p-3">
            {worldBody}
          </GlassCard>
        </>
      ) : (
        <>
          <div className="clk-card clk-hero-card">{heroBody}</div>
          <div className="clk-card clk-calendar-card">{calendarBody}</div>
          <div className="clk-card clk-world-card">{worldBody}</div>
        </>
      )}
    </div>
  )
}
