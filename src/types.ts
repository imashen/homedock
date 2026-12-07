export type Scope = 'internal' | 'external' | 'both'
export type CardType = 'link' | 'info'
export type Status = 'online' | 'closed' | 'unknown'
export type FilterMode = 'all' | 'internal' | 'external'
export type ViewMode = 'grid' | 'list'
export type UiStyle = 'paper' | 'glass'
export type WindowId = 'finder' | 'terminal' | 'radar'

export type SidebarFilter =
  | { kind: 'all' }
  | { kind: 'favorites' }
  | { kind: 'terminal' }
  | { kind: 'category'; name: string }

export interface DashboardMeta {
  title: string
  subtitle: string
  headline: string
  description: string
  repo?: string
  icp?: string
}

export interface SiteMeta {
  id: string
  name: string
  description: string
  category: string
  scope: Scope
  type: CardType
  url?: string
  icon: string
  ports?: string[]
  host?: string
  command?: string
  pinned?: boolean
  tags?: string[]
  status?: Status
  note?: string
}

export interface DashboardData {
  meta: DashboardMeta
  sites: SiteMeta[]
}

export interface WindowGeometry {
  x: number
  y: number
  width: number
  height: number
  zIndex: number
  open: boolean
  minimized: boolean
  maximized: boolean
}
