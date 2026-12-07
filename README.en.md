# HomeDock OS

> 中文说明：[README.md](./README.md)

A pure-static, zero-backend Homelab & self-hosted service portal. Built with **React + TypeScript + Vite** and driven by a single `public/config/sites.yaml` file, pairing a **macOS Tahoe Liquid Glass / Anthropic Warm-Paper dual-style desktop workspace** with a dedicated **iOS-inspired mobile launcher**.

---

## Key Features

- **Dual Visual Styles + Light & Dark Themes**
  - **Liquid Glass**: Paired light and dark wallpapers with `backdrop-filter` diffusion, cursor-tracking radial specular highlights, directional rim reflections, and elastic spring transitions.
  - **Classic Paper**: Restrained warm-paper editorial palette with subtle architectural linework for distraction-free clarity.
- **macOS Desktop Environment**
  - **Category Folders on Desktop**: Vertical right-aligned sky-blue macOS folders generated from YAML categories; clicking any folder launches **Finder** directly into that category.
  - **Context-Aware Menu Bar**: Both the top-left logo menu and the active app title open live dropdowns (quick service links, copy SSH/RDP commands, rescan reachability, hide/close window).
  - **Control Center & Clock Calendar**: Floating Control Center toggles UI style, theme, network scope, NetBird status, and wallpaper brightness; clicking the clock reveals a live clock, lunar date, interactive monthly calendar, and `UTC / Zurich / Helsinki` world clocks.
  - **Smooth GPU Dock**: Cosine-interpolated magnification driven by `requestAnimationFrame`.
- **Productivity & Network Tools**
  - **Service Index (`⌘K`)**: Instant search across names, IPs, ports, and tags with keyboard navigation, favorites, and scope tabs.
  - **Multi-Engine Web Search**: Iridescent top-bar orb supporting `Google`, `Bing`, `DuckDuckGo`, and `GitHub` in a new tab.
  - **Reachability Radar & Terminal Console**: Client-side concurrent endpoint probing with latency bars plus one-click SSH/RDP command copying.
- **Dedicated Mobile Launcher (`< 768px`)**: Custom 4-tab mobile layout with Bento clock summary, recent visits, quick launch grid, and mobile radar checks.

---

## Showcase

### Desktop · Light Liquid Glass & Reachability Radar
![Light Liquid Glass Desktop](docs/screenshots/desktop-glass.png)

### Desktop · Finder & Context-Aware App Menu
![Finder & App Menu](docs/screenshots/desktop-finder.png)

### Desktop · Dark Mode, Terminal & Control Center
![Dark Liquid Glass & Control Center](docs/screenshots/desktop-dark.png)

### Mobile · Dedicated Launcher Layout
![Mobile Launcher](docs/screenshots/mobile-launcher.png)

---

## Quick Start

```bash
pnpm install      # Install dependencies
pnpm dev          # Start local dev server
pnpm build        # Type-check and build static dist/
pnpm preview      # Preview production build
```

---

## Configuration

The repository ships with **sanitized placeholder examples** in [public/config/sites.yaml](./public/config/sites.yaml) (`10.0.0.*` internal IPs and `*.example.com` domains). Edit the file and click **重载配置** in the top-left menu to reload without rebuilding.

| Field | Description | Example |
| --- | --- | --- |
| `name` | Service display name | Required |
| `desc` | Short summary | Optional |
| `url` | Target URL (renders as clickable link service) | `https://service.example.com` |
| `host` | Host IP or domain (for terminal/port cards) | `10.0.0.10` |
| `ports` | Port badges | `["22 / SSH"]` |
| `command` | Custom command to copy on click | `ssh root@10.0.0.10` |
| `icon` | Semantic icon key or emoji | `router`, `layers`, `storage`, `docker` |
| `scope` | Network filter scope (inherits group default) | `internal` / `external` / `both` |
| `pinned` | Pin to desktop Dock and mobile quick launch | `true` / `false` |
| `status` | Preset status badge | `online` / `closed` / `unknown` |
| `tags` | Keywords indexed by `⌘K` search | `[proxmox, vm]` |

---

## Static Deployment

Run `pnpm build` and deploy the generated `dist/` folder to GitHub Pages, Cloudflare Pages, Vercel, Nginx, or any static file server.

---

## License

MIT
