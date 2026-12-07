import type { PointerEvent } from 'react'

/**
 * Updates CSS `--gx` / `--gy` pointer coordinates on Liquid Glass surfaces so
 * specular highlights track the cursor smoothly across pills and cards.
 */
export function onGlassPointerMove(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget
  const rect = el.getBoundingClientRect()
  el.style.setProperty('--gx', `${(e.clientX - rect.left).toFixed(1)}px`)
  el.style.setProperty('--gy', `${(e.clientY - rect.top).toFixed(1)}px`)
}
