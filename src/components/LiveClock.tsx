import { memo, useEffect, useState } from 'react'

export type ClockFormat = 'time' | 'hm' | 'date' | 'short-date'

interface LiveClockProps {
  format: ClockFormat
  className?: string
}

function formatNow(now: Date, format: ClockFormat): string {
  switch (format) {
    case 'hm':
      return now.toLocaleTimeString('zh-CN', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
      })
    case 'time':
      return now.toLocaleTimeString('zh-CN', { hour12: false })
    case 'short-date':
      return now.toLocaleDateString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        weekday: 'short',
      })
    case 'date':
      return now.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        weekday: 'short',
      })
  }
}

export const LiveClock = memo(function LiveClock({ format, className }: LiveClockProps) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const intervalMs = format === 'hm' ? 15000 : 1000
    const timer = setInterval(() => setNow(new Date()), intervalMs)
    return () => clearInterval(timer)
  }, [format])

  return <span className={className}>{formatNow(now, format)}</span>
})
