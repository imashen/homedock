import yaml from 'js-yaml'
import type { DashboardData, DashboardMeta, Scope, SiteMeta, Status } from './types'

export const DEFAULT_META: DashboardMeta = {
  title: '家庭服务导航',
  subtitle: 'HOMEDOCK OS · NETBIRD MESH',
  headline: '家里的每一台设备，都从这一页出发。',
  description:
    '统一收纳内网基础设施、SSH/RDP 终端与外网自托管服务。连接 NetBird 之后，无论身在何处，访问路径保持一致。',
  repo: 'https://github.com/imashen/homedock',
  icp: '',
}

interface RawItem {
  name?: string
  desc?: string
  description?: string
  scope?: Scope
  type?: 'link' | 'info'
  url?: string
  icon?: string
  ports?: string[]
  host?: string
  command?: string
  pinned?: boolean
  tags?: string[]
  status?: Status
  note?: string
}

interface RawGroup {
  name?: string
  scope?: Scope
  items?: RawItem[]
}

interface RawYamlConfig {
  meta?: Partial<DashboardMeta>
  groups?: RawGroup[]
}

function normalizeItem(
  item: RawItem,
  groupName: string,
  groupScope: Scope | undefined,
  index: number,
): SiteMeta {
  const name = (item.name ?? '').trim() || `未命名服务 ${index + 1}`
  const url = item.url?.trim() || undefined
  const type = item.type ?? (url ? 'link' : 'info')
  const scope: Scope = item.scope ?? groupScope ?? (url ? 'external' : 'internal')

  return {
    id: `${groupName}-${name}`,
    name,
    description: (item.desc ?? item.description ?? '').trim(),
    category: groupName,
    scope,
    type,
    url: type === 'link' ? url : undefined,
    icon: item.icon?.trim() || (type === 'link' ? 'link' : 'terminal'),
    ports: item.ports,
    host: item.host?.trim(),
    command: item.command?.trim(),
    pinned: Boolean(item.pinned),
    tags: item.tags?.map((t) => String(t).trim()).filter(Boolean),
    status: item.status ?? 'online',
    note: item.note?.trim(),
  }
}

/**
 * 纯静态加载站点配置（public/config/sites.yaml）
 */
export async function loadDashboard(signal?: AbortSignal): Promise<DashboardData> {
  const base = import.meta.env.BASE_URL || '/'
  const res = await fetch(`${base}config/sites.yaml`, { cache: 'no-store', signal })

  if (!res.ok) {
    throw new Error(`无法读取配置文件 config/sites.yaml (HTTP ${res.status})`)
  }

  const text = await res.text()
  const parsed = yaml.load(text) as RawYamlConfig | null

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('config/sites.yaml 内容格式无效')
  }

  const meta: DashboardMeta = {
    title: parsed.meta?.title?.trim() || DEFAULT_META.title,
    subtitle: parsed.meta?.subtitle?.trim() || DEFAULT_META.subtitle,
    headline: parsed.meta?.headline?.trim() || DEFAULT_META.headline,
    description: parsed.meta?.description?.trim() || DEFAULT_META.description,
    repo:
      parsed.meta?.repo !== undefined ? parsed.meta.repo.trim() || undefined : DEFAULT_META.repo,
    icp: parsed.meta?.icp !== undefined ? parsed.meta.icp.trim() || undefined : DEFAULT_META.icp,
  }

  const sites: SiteMeta[] = []
  let idx = 0

  for (const group of parsed.groups ?? []) {
    const groupName = (group.name ?? '').trim() || '其他'
    for (const item of group.items ?? []) {
      sites.push(normalizeItem(item, groupName, group.scope, idx++))
    }
  }

  return { meta, sites }
}

/** 安全提取 URL 的主机与端口 */
export function hostOf(url?: string): string {
  if (!url) return ''
  try {
    return new URL(url).host
  } catch {
    return url.replace(/^https?:\/\//, '').replace(/\/+$/, '')
  }
}

/** 优先返回配置中显式定义的快捷命令，否则按端口自动推导 */
export function accessCommand(site: SiteMeta): string | null {
  if (site.command) return site.command
  const host = site.host || hostOf(site.url)
  if (!host) return null
  const ports = site.ports ?? []
  if (ports.some((p) => p.includes('3389'))) return `mstsc /v:${host}:3389`
  if (ports.some((p) => p.includes('22'))) return `ssh root@${host}`
  return null
}

/** 格式化展示用端点（去除协议头和尾部斜杠，保留路径和端口） */
export function formatEndpoint(site: SiteMeta): string {
  if (site.host) return site.host
  if (!site.url) return ''
  try {
    const parsed = new URL(site.url)
    const path = parsed.pathname === '/' ? '' : parsed.pathname
    return `${parsed.host}${path}`
  } catch {
    return site.url.replace(/^https?:\/\//, '').replace(/\/+$/, '')
  }
}
