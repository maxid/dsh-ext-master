# Changelog

本仓库的 tag 与 [DeepSeek Harness 官方版本](https://github.com/deepseek-ai/deepseek-harness/releases)一一对应，命名沿用官方的 `dsh-v<版本>`。一个 tag 表示"该插件状态已在这个 DSH 版本上验证"。

## dsh-v0.3.0-rc.4 — 2026-12-18

适配 DSH `0.3.0-rc.4`（当前最新 / 当前桌面版），同时保留 0.2.x 的旧 tag。

### 变更

- `engines.dsh` 由 `>=0.2.1-rc.3 <0.3.0-0` 调整为 `^0.3.0-rc.4`（即 `>=0.3.0-rc.4 <0.4.0-0`）：接受 0.3.0-rc.4 及其后的 0.3.x；0.2.x 继续使用 `dsh-v0.2.1-rc.5`。
- 版本 `0.2.1` → `0.2.2`。
- 运行时 Host/Client 代码无需改动：核对 0.3 源码确认 `webserver/index-inject` 的 `{kind:'global',name,value}` 行仍受支持，`DocumentPreviewRegistry` 仍暴露 `getSnapshot()`/`subscribe()`，Markdown 预览定义 id 与可变的 `extensions` 数组未变。
- README 更新版本对应表、`engines.dsh` 说明与安装命令；新增本条目。

### 升级指南核对（0.2.1-rc.5 → 0.3.0-rc.4）

- `v0.2.2-rc.2/connection-page-peer`：`webserver/index-inject` 仍以行表派发（0.3 改为把 WebServer 作为事件 subject，本插件的普通监听器不受影响），路由准入变化不涉及本插件的注入事件。
- `v0.2.3-alpha.2/client-packages-dynamic-plugins`：`ui-slots` 等改为 `immediately` 动态插件，不影响本插件（只依赖 `documentPreviews` 服务与页面模块表）。
- `v0.2.2-rc.2/client-module-metadata`：本插件客户端是手写、无构建的 bundle，不生成 CSS Modules，也不携带 `meta`。
- `v0.2.3-alpha.2/react-19-client-runtime`：本插件客户端 factory 不 require React，不受 React 19 升级影响。
- 其余指南涉及的工具注册表、会话存储、电脑操作、Forge、Office 等表面本插件均未使用。

### 验证

- **DSH 0.3.0-rc.4**：把当前桌面 profile 复制到隔离 `DSH_HOME`，以 `link:` 方式装入本仓库并用 0.3.0-rc.4 CLI 启动 Web。旧版 `0.2.1` 被拒：`skipping profile bundle "dsh-ext-master": ... requirements {"engines.dsh":">=0.2.1-rc.3 <0.3.0-0"}`；改为 `^0.3.0-rc.4` 后正常启动，无本插件相关的跳过/报错。
- Host：带启动 token 登录后返回的 index 包含 `globalThis["__DSH_DOCUMENT_PREVIEW_EXTENSIONS__"] = {"markdown":["mdc"]}`；`dsh-ext-master/client.js` 出现在 client bundle 图中并实际被浏览器加载。
- Client：无头 Chrome 加载同一个 Web 实例；在页面脚本运行前于 `Array.prototype.push` 上打的观测点捕获到本插件向已注册的 Markdown 预览定义 `["md","markdown"]` 追加 `"mdc"`，且未捕获页面/React 错误。
- 同 profile 的 `dsh-github-aide` 0.1.2（`engines.dsh: ^0.3.0-rc.3`）也在 rc.4 上复核：client bundle 加载、侧边栏「GitHub Aide」入口渲染、`/plugins/dsh-github-aide/status` 匿名 401 / 登录 200。

## dsh-v0.2.1-rc.5 — 2026-11-02

适配 DSH `0.2.1-rc.5`，同时保留 `0.2.1-rc.3` 支持。

### 变更

- `engines.dsh` 由 `>=0.2.1-rc.3` 收紧为 `>=0.2.1-rc.3 <0.3.0-0`：覆盖 rc.5，同时让 DSH 在进入 0.3（含其 alpha/rc 预发布）时按 `engines.dsh` 明确提示不兼容，而不是静默出错。
- 版本 `0.2.0` → `0.2.1`。
- README 增加「版本对应（tag）」表与按 tag 安装的说明；新增本 CHANGELOG。

### 验证

- **DSH 0.2.1-rc.5**：把插件装进独立 profile，真实启动 Web 服务，确认 Host 半注入的 `globalThis.__DSH_DOCUMENT_PREVIEW_EXTENSIONS__` 为 `{"markdown":["mdc"]}`，且 `dsh-ext-master/client.js` 正常出现在 client bundle 图中并成功加载执行（`documentPreviews` patch 生效，含晚注册补丁）。
- **DSH 0.2.1-rc.3**：当前桌面版日常使用验证。
- 0.2.1-rc.4 与 rc.5 之间只有 ACP 诊断输出修复（见官方 release notes），行为与 rc.5 一致。

## dsh-v0.2.1-rc.3 — 2026-11-02

当前已发布状态（`0.2.0`）在 DSH `0.2.1-rc.3` 上的验证基线，作为 rc.3 对应的 tag。

- Host：`webserver/index-inject` 注入配置。
- Client：`documentPreviews` 注册表 patch。

## 0.2.0 — 2026-10-28

- 更名为 `dsh-ext-master`，预览扩展配置按预览类型分组（`previews.markdown: [mdc]` 等）。

## 0.1.x

- 初版：把可配置的 Markdown 后缀（默认 `.mdc`）追加到 DSH 文档预览定义。
