import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { SiteMeta } from '../types'

export type ProbeState = 'pending' | 'up' | 'down' | 'blocked'

export interface ProbeResult {
  state: ProbeState
  latency?: number
}

const TIMEOUT_MS = 4000
const CONCURRENCY = 6

function isMixedContent(targetUrl: string): boolean {
  if (typeof window === 'undefined') return false
  if (window.location.protocol !== 'https:') return false
  try {
    return new URL(targetUrl, window.location.href).protocol === 'http:'
  } catch {
    return false
  }
}

async function probeOne(url: string): Promise<ProbeResult> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS)
  const start = performance.now()
  try {
    await fetch(url, {
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
    })
    const latency = Math.max(1, Math.round(performance.now() - start))
    return { state: 'up', latency }
  } catch {
    return { state: 'down' }
  } finally {
    window.clearTimeout(timer)
  }
}

export function useReachability(sites: SiteMeta[]) {
  const targets = useMemo(
    () => sites.filter((s) => s.type === 'link' && Boolean(s.url)),
    [sites],
  )

  const [results, setResults] = useState<Record<string, ProbeResult>>({})
  const [running, setRunning] = useState(false)
  const [lastRun, setLastRun] = useState<Date | null>(null)
  const runIdRef = useRef(0)

  useEffect(() => {
    return () => {
      runIdRef.current += 1
    }
  }, [])

  const run = useCallback(async () => {
    if (targets.length === 0) return
    const runId = ++runIdRef.current
    setRunning(true)

    const initial: Record<string, ProbeResult> = {}
    const queue: SiteMeta[] = []
    for (const site of targets) {
      if (site.url && isMixedContent(site.url)) {
        initial[site.id] = { state: 'blocked' }
      } else {
        initial[site.id] = { state: 'pending' }
        queue.push(site)
      }
    }
    setResults(initial)

    let cursor = 0
    const workerCount = Math.min(CONCURRENCY, queue.length)
    const workers = Array.from({ length: workerCount }, async () => {
      while (cursor < queue.length) {
        if (runIdRef.current !== runId) return
        const idx = cursor++
        const site = queue[idx]
        if (!site?.url) continue
        const res = await probeOne(site.url)
        if (runIdRef.current !== runId) return
        setResults((prev) => ({ ...prev, [site.id]: res }))
      }
    })

    await Promise.all(workers)
    if (runIdRef.current !== runId) return
    setRunning(false)
    setLastRun(new Date())
  }, [targets])

  return { targets, results, running, lastRun, run }
}
