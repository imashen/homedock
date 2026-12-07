# HomeDock OS · 家庭服务导航

> English version: [README.en.md](./README.en.md)

一个纯静态、零后端的现代家庭实验室（Homelab）与私人服务空间入口。桌面端采用 **macOS Tahoe 液态玻璃 / Anthropic 经典暖纸双风格视窗**，移动端拥有独立的 **iOS 风格 Launcher**，完全由单一 `public/config/sites.yaml` 驱动，构建后可直接部署到任意静态空间。

---

## 核心特性

- **双视觉风格 + 明暗主题**
  - **液态玻璃（Liquid Glass）**：内置明暗双色 macOS 风格壁纸，搭载 `backdrop-filter` 光学模糊、光标追踪径向高光与棱边折射效果。
  - **经典纸感（Paper）**：克制的暖白纸张质感搭配建筑线条底纹，专注清晰的信息阅读。
- **macOS 桌面工作区**
  - **桌面分类文件夹**：桌面右侧按 `sites.yaml` 分组生成天蓝色 macOS 文件夹，点击直接唤起对应目录的 **服务中枢（Finder）**。
  - **可点击应用菜单**：顶部菜单栏左上角 Logo 与加粗的当前应用名称均可点击展开上下文菜单（预览节点、快速复制命令、重新探测、隐藏/关闭窗口）。
  - **控制中心与时钟日历**：右上角控制中心集成风格切换、明暗主题、访问范围、NetBird 状态卡与壁纸亮度滑块；点击时间展开实时时钟、农历、交互式月历与 `UTC / 瑞士 / 芬兰` 世界时钟。
  - **Dock 物理放大**：底部 Dock 栏采用连续余弦插值 + `requestAnimationFrame` 实现顺滑 GPU 缩放动画。
- **效率工具**
  - **服务索引（`⌘K`）**：全局检索服务名称、IP、端口与标签，支持方向键导航、回车直达、收藏星标与分类过滤。
  - **多引擎网页搜索**：顶部炫彩球体入口支持切换 `Google` / `Bing` / `DuckDuckGo` / `GitHub`，输入即在新窗口打开。
  - **连通雷达 & 终端控制台**：浏览器端实时并发探测 HTTP/HTTPS 延迟分布；SSH / RDP 节点支持一键复制连接指令。
- **独立移动端布局（`< 768px`）**：专为手机设计的底部四页签（主页 / 全部 / 终端 / 系统）、Bento 时钟汇总卡与快捷直达宫格。

---

## 界面预览

### 桌面端 · 浅色液态玻璃 & 连通雷达
![桌面端浅色液态玻璃](docs/screenshots/desktop-glass.png)

### 桌面端 · 服务中枢（Finder）& 上下文应用菜单
![服务中枢与应用菜单](docs/screenshots/desktop-finder.png)

### 桌面端 · 深色模式、终端控制台与控制中心
![深色液态玻璃与控制中心](docs/screenshots/desktop-dark.png)

### 移动端 · 独立 Launcher 布局
![移动端 Launcher](docs/screenshots/mobile-launcher.png)

---

## 快速开始

```bash
pnpm install      # 安装依赖
pnpm dev          # 启动本地开发服务器
pnpm build        # 类型检查并生成 dist/ 纯静态产物
pnpm preview      # 本地预览构建产物
```

---

## 配置说明

仓库默认内置了**脱敏占位配置** [public/config/sites.yaml](./public/config/sites.yaml)（使用 `10.0.0.*` 内网占位地址与 `*.example.com` 占位域名），修改后在页面左上角系统菜单点击「重载配置」即可生效，无需重新编译。

### 字段一览

| 字段 | 说明 | 可选值 / 示例 |
| --- | --- | --- |
| `name` | 服务名称 | 必填 |
| `desc` | 一句话描述 | 可选 |
| `url` | 访问链接（填写即渲染为可点击服务） | `https://service.example.com` |
| `host` | 主机 IP 或域名（终端/端口条目使用） | `10.0.0.10` |
| `ports` | 端口标签列表 | `["22 / SSH"]` |
| `command` | 自定义复制命令（省略时自动推导） | `ssh root@10.0.0.10` |
| `icon` | 语义图标名或 emoji | `router`, `layers`, `storage`, `docker` 等 |
| `scope` | 网络范围筛选（可继承分组配置） | `internal` / `external` / `both` |
| `pinned` | 是否固定到桌面 Dock 与移动端常用直达 | `true` / `false` |
| `status` | 预设运行状态 | `online` / `closed` / `unknown` |
| `tags` | `⌘K` 服务索引检索关键词 | `[proxmox, vm]` |

---

## 静态部署

执行 `pnpm build` 后，`dist/` 目录即为完整的纯静态站点，可直接托管至：

- Nginx / Caddy / 1Panel / Cloudflare Pages / Vercel / GitHub Pages
- 或直接通过局域网任意 HTTP 静态服务器提供访问

---

## 许可证

MIT
