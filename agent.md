# HomeDock OS 协作指南

## 启动与构建

HomeDock OS 是用 React、TypeScript 和 Vite 构建的静态服务导航。`pnpm dev` 启动开发服，`pnpm build` 运行 TypeScript 检查并生成 `dist/`，`pnpm preview` 预览构建产物。服务目录由 `public/config/sites.yaml` 提供。

## 分工

| 负责范围 | 入口 |
| --- | --- |
| 共享偏好、收藏、快捷键、配置加载 | `index.html`、`src/App.tsx`、`src/config.ts`、`src/types.ts` |
| 桌面窗口、Finder、Dock 和菜单栏 | `src/components/desktop/`、`src/styles/desktop.css` |
| 移动主页、浏览和系统页 | `src/components/mobile/`、`src/styles/mobile.css` |
| 服务索引和键盘交互 | `src/components/CommandPalette.tsx`、`src/styles/base.css` 中的服务索引样式 |
| 主题变量与玻璃表面 | `src/styles/tokens.css`、`src/styles/glass.css` |
| 连通检测 | `src/hooks/useReachability.ts` |

并行开发时先约定文件范围和共享接口。跨入口使用的类型、数据状态和浏览器存储由集成负责人协调。交接时列出修改的文件、验证结果和待确认项，由集成负责人合并后验证构建和跨端行为。

## 行为约定

- 首次访问使用液态玻璃。`index.html` 中的预渲染样式和 `App.tsx` 中的初始状态必须一致。用户手动选择的界面风格保存在 `hd-style-preference`。
- 桌面连通雷达启动时关闭，经用户从桌面入口打开后才开始首次检测。移动端从系统页手动发起检测。验证检测流程时使用本地测试服务或拦截测试请求。
- 收藏按服务 ID 存储在 `hd-favorites`，由 `App.tsx` 提供给桌面、移动端和服务索引。YAML 中的 `pinned` 继续控制配置固定的快捷入口。修改服务分组或名称时留意现有 ID 由两者组成，收藏和最近访问依赖这个 ID。
- 配置重载成功后更新服务目录，失败时保留之前成功加载的目录并提示原因。首次加载失败时显示错误与重试入口。

## 集成检查

- 用新浏览器状态检查默认风格和雷达关闭状态，再检查经典风格刷新后的恢复。
- 在桌面 Finder、移动端和服务索引添加和移除收藏，检查同一浏览器刷新后的结果。
- 使用名称、标签、端口、地址等组合词测试搜索，检查方向键、Enter、Escape 和焦点恢复。
- 检查配置重载成功和失败的界面反馈，并执行 `pnpm build`。
