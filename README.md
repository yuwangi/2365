# 2365 Code Comparison Tool

一个基于 Electron + Monaco Editor 的现代化代码比对工具，支持文件与文件夹的差异对比。

## 🛠 技术栈
- **Frontend**: React + TypeScript + Vite + TailwindCSS
- **Editor**: Monaco Editor (VS Code 核心编辑器)
- **Desktop Runtime**: Electron
- **Containerization**: Docker + Nginx

## 🚀 启动指南 (How to Run)

### 🔴 一键启动 (推荐)
本项目提供了一个 `run.sh` 脚本，可以同时启动 Docker (Web版) 和 Electron (桌面版)。

```bash
sh run.sh
```
- **Docker/Web**: 脚本会启动后端/Nginx 容器，访问 [http://localhost:3000](http://localhost:3000)。
- **Electron**: 脚本会自动安装前端依赖并启动桌面客户端。

---

### 方式一：Docker 独立启动 (Web 版)
满足交付要求的容器化启动方式，支持浏览器端文件/文件夹选择。

1. 确保 Docker Desktop 已启动。
2. 在项目根目录执行：
   ```bash
   docker compose up --build
   ```
3. 等待容器启动完成。
4. 浏览器访问：[http://localhost:3000](http://localhost:3000)
   > **注意**: Web 版为适配容器环境，使用浏览器文件 API (`WebFileSystem`)。
   > - **文件比对**: 打开文件选择框时，选择**两个文件**。
   > - **文件夹比对**: 需要分别选择 **"源文件夹 (Left)"** 和 **"目标文件夹 (Right)"** 进行结构对比。

### 方式二：本地开发 (完整 Electron 版)
体验完整的文件系统访问功能，支持原生对话框和 CLI 参数。

1. 进入前端目录：
   ```bash
   cd frontend
   ```
2. 安装依赖：
   ```bash
   npm install
   ```
3. 启动开发环境：
   ```bash
   npm run dev
   ```
   这将同时启动 Vite 开发服务器和 Electron 窗口。

### 方式三：构建桌面端安装包 (Electron)
生成 `.dmg` 或 `.app` 文件（macOS）。

```bash
cd frontend
npm run build
```
构建产物将位于 `frontend/dist` 目录下。

### 命令行使用 (CLI)
在本地 Electron 模式下，支持命令行参数启动比对：

> **注意**: 命令行中指定的文件或文件夹**必须真实存在**，否则工具启动后将无法读取内容。

```bash
# 进入前端目录
cd frontend

# 【示例】比对两个文件 (需确保文件存在)
echo "hello world" > a.js
echo "hello electron" > b.js
npm run dev -- a.js b.js

# 【示例】比对两个文件夹 (需确保文件夹存在)
mkdir folderA folderB
npm run dev -- ./folderA ./folderB
```

## 🔗 服务地址 (Services)
- **Frontend (Web Mode)**: http://localhost:3000

## 🧪 验证步骤 (Verification)
1. **启动容器**: 运行 `docker compose up`。
2. **访问 Web UI**: 打开 `http://localhost:3000`。
3. **文件夹比对 (Structural Diff)**:
    - 点击“文件夹比对”卡片。
    - 在设置页点击“选择文件夹”分别加载 **Left** 和 **Right** 两个不同的文件夹。
    - 点击“开始比对”。
    - 查看文件结构差异列表：
        - 🔴 **红色**: 仅在 Left 存在（删除）。
        - 🟢 **绿色**: 仅在 Right 存在（新增）。
        - ⚪ **灰色**: 两边都存在（Common）。
    - 点击列表中的文件，右侧将显示具体内容的 Diff。

## ✨ 特性
- **现代化 UI**: 采用深色主题、渐变卡片和流畅的微交互。
- **全中文文案**: 界面语言完全本地化。
- **Web/Electron 双模式**: 智能识别运行环境，Web 端使用虚拟文件系统，桌面端使用原生 IPC。
- **结构化目录比对**: 递归扫描文件夹，清晰展示新增、删除、共同文件。
- **CLI 支持**: 支持命令行参数快速启动比对。

---
**注意**: 本项目严格遵循 Docker All-in-One 交付标准，Web 端通过 `WebFileSystem` 模拟实现了完整的文件操作流程。
