# Excalidraw Agent — 打包 & 分发指南

> 最后更新：2025-04

---

## 目录

1. [项目构建原理](#1-项目构建原理)
2. [Windows 安装包（推荐方式：GitHub Actions）](#2-windows-安装包推荐方式github-actions)
3. [Windows 安装包（本机 Windows 直接构建）](#3-windows-安装包本机-windows-直接构建)
4. [macOS DMG 包](#4-macos-dmg-包)
5. [应用包内容说明（隐藏源码）](#5-应用包内容说明隐藏源码)
6. [版本发布流程](#6-版本发布流程)
7. [常见问题排查](#7-常见问题排查)
8. [图标替换](#8-图标替换)

---

## 1. 项目构建原理

```
源码
 ├─ src/          React 渲染进程 (TypeScript + Tailwind)
 └─ electron/     主进程 + preload (TypeScript)

构建工具
 ├─ Vite          → 打包渲染进程到 dist/
 │                → 打包主进程/preload 到 dist-electron/
 └─ electron-builder → 将 dist/ + dist-electron/ + better-sqlite3 原生模块
                       打包成平台安装包，放到 release/
```

**关键依赖说明：**

| 包 | 用途 | 构建方式 |
|---|---|---|
| `@excalidraw/excalidraw` | 画布组件 | Vite 静态打包到 dist/ |
| `openai` | LLM API 调用 | Vite 打包到 dist-electron/main.js |
| `better-sqlite3` | SQLite 本地持久化 | **原生模块**，需针对目标平台 Electron ABI 编译，单独随包发布 |
| `react`, `zustand` | UI 状态管理 | Vite 打包到 dist/ |

`better-sqlite3` 是唯一的原生 C++ 模块，不能直接编译为跨平台二进制，**这是 Windows 包必须在 Windows 环境编译的根本原因**。

---

## 2. Windows 安装包（推荐方式：GitHub Actions）

### 为什么用 GitHub Actions？

从 macOS 交叉编译 `better-sqlite3` 的 Windows 原生二进制需要 Windows SDK，配置极为复杂且不可靠。最简单可靠的方案是直接在 GitHub 的 Windows 虚拟机上构建。

### 前置条件

- 项目已推送到 GitHub（public 或 private 均可）
- 代码仓库根目录存在 `.github/workflows/build-windows.yml`（已配置好）

### 步骤

**方式 A：推送版本 Tag（正式发版）**

```bash
# 1. 确保代码已提交并推送
git add -A && git commit -m "release: v1.0.0"
git push

# 2. 打 tag 并推送
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions 自动触发，约 10-15 分钟后在 **Actions → Build Windows Installer → Artifacts** 下载 `ExcalidrawAgent-Windows-v1.0.0.zip`，解压得到 `Excalidraw Agent-Setup-1.0.0.exe`。

**方式 B：手动触发（测试用）**

1. GitHub 仓库页面 → **Actions** → **Build Windows Installer**
2. 右上角点击 **Run workflow**
3. 填写版本标签（如 `manual` 或 `v1.0.1-test`）→ **Run workflow**

### 产物位置

```
Actions → 对应 workflow 运行 → Artifacts
└── ExcalidrawAgent-Windows-v*.zip
    └── Excalidraw Agent-Setup-1.0.0.exe   ← 分发给用户的安装包
```

### 安装包特性

- NSIS 安装向导，**不需要管理员权限**（per-user 安装）
- 用户可选择安装目录
- 自动创建桌面快捷方式 + 开始菜单项
- 可从「控制面板 → 程序」正常卸载
- 包含完整 Electron 运行时，目标机器**无需安装 Node.js 或任何依赖**

---

## 3. Windows 安装包（本机 Windows 直接构建）

如果你有 Windows 机器（或 VM），可以在上面直接构建，无需 GitHub Actions。

### 前置条件（在 Windows 上安装）

```
Node.js 20 LTS         https://nodejs.org/
Python 3.11            https://www.python.org/  (node-gyp 依赖)
Visual Studio Build Tools 2022
  → 安装时勾选 "Desktop development with C++"
```

### 构建步骤

```powershell
# 1. 克隆/拉取代码
git clone <repo-url>
cd excalidraw

# 2. 安装依赖（自动编译 better-sqlite3）
npm ci

# 3. 打包 Windows 安装包
npm run build:win

# 4. 安装包输出位置
dir release\
# → Excalidraw Agent-Setup-1.0.0.exe
```

---

## 4. macOS DMG 包

在 macOS 机器上：

```bash
npm ci
npm run build:mac
# → release/Excalidraw Agent-1.0.0-arm64.dmg  (Apple Silicon)
# → release/Excalidraw Agent-1.0.0-x64.dmg    (Intel)
```

---

## 5. 应用包内容说明（隐藏源码）

`electron-builder.yml` 配置了 `asar: true`，所有 JS 源文件被打包进 `app.asar` 二进制归档，普通用户无法直接查看。实际分发包结构：

```
Excalidraw Agent/
├── Excalidraw Agent.exe       主程序
├── resources/
│   ├── app.asar               所有 JS/CSS/HTML（二进制归档）
│   └── app.asar.unpacked/
│       └── node_modules/
│           └── better-sqlite3/
│               └── build/Release/
│                   └── better_sqlite3.node   原生模块（必须在 asar 外）
└── [Electron 运行时相关文件]
```

**node_modules 中只包含 better-sqlite3 及其两个 JS 依赖：**
- `better-sqlite3` — SQLite 原生模块
- `bindings` — 定位 .node 文件的辅助库
- `file-uri-to-path` — bindings 的依赖

其他所有依赖（React、Excalidraw、OpenAI SDK 等）已由 Vite 静态打包进 `app.asar`，不出现在 node_modules 中，进一步减小包体积。

---

## 6. 版本发布流程

```bash
# 1. 修改 package.json 中的 version 字段
npm version patch   # 1.0.0 → 1.0.1（补丁）
# 或
npm version minor   # 1.0.0 → 1.1.0（新功能）
# 或
npm version major   # 1.0.0 → 2.0.0（重大更新）

# npm version 自动 commit + 打 tag

# 2. 推送代码和 tag（触发 GitHub Actions 自动构建）
git push && git push --tags
```

---

## 7. 常见问题排查

### Q: GitHub Actions 构建失败，报 `node-gyp` 错误

检查 workflow 日志中的 Python 版本。确保 `actions/setup-python` 步骤成功，且 `PYTHON=python` 环境变量已设置。

### Q: 安装后打开 app，报 `Cannot find module 'better-sqlite3'`

`asarUnpack` 配置可能未生效，或 `files` 中缺少 `better-sqlite3` 路径。检查 `release/win-unpacked/resources/app.asar.unpacked/node_modules/better-sqlite3/` 目录是否存在。

### Q: 安装后数据库路径在哪？

数据库文件存储在系统 userData 目录，不在安装目录：
- Windows: `C:\Users\<用户名>\AppData\Roaming\Excalidraw Agent\excalidraw-agent.db`
- macOS: `~/Library/Application Support/Excalidraw Agent/excalidraw-agent.db`

Canvas 快照默认存储在：
- Windows: `C:\Users\<用户名>\.excalidraw-agent\snapshots\`
- macOS: `~/.excalidraw-agent/snapshots/`

用户可在 Settings → Save Directory 中修改快照目录。

### Q: 从 macOS 直接运行 `npm run build:win` 失败

预期行为。`better-sqlite3` 的 Windows 原生模块无法在 macOS 上编译。请使用 [GitHub Actions 方式](#2-windows-安装包推荐方式github-actions) 或在 Windows 机器上构建。

### Q: 安装包过大？

当前包含完整 Electron 运行时（约 80-100 MB），这是 Electron 应用的正常大小。可通过以下方式优化：
- 确认 `files` 中 `"!node_modules/**"` 规则生效（只留 better-sqlite3）
- 检查 `release/win-unpacked/` 目录，确认没有多余的 node_modules

---

## 8. 图标替换

在 `build-assets/` 目录放置图标文件（目录不存在时创建）：

| 文件名 | 平台 | 规格 |
|---|---|---|
| `icon.ico` | Windows | 256×256 px，.ico 格式（含多尺寸） |
| `icon.icns` | macOS | .icns 格式 |
| `icon.png` | Linux | 512×512 px，PNG |

然后在 `electron-builder.yml` 中取消对应 `icon:` 行的注释。

推荐工具：[icoconvert.com](https://icoconvert.com/)（PNG → ICO）、[cloudconvert.com](https://cloudconvert.com/)（PNG → ICNS）
