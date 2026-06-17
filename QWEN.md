# TaskReminder (任务提醒器) — Project Context

## 项目概述

**TaskReminder** 是一款基于 Electron + React 的 Windows 桌面任务管理应用。它支持两类任务：

1. **手动任务 (Manual Task)**：为每个任务单独设置提醒开始日期、截止日期和提醒频率，按照设定的频率定期提醒用户检查任务。
2. **自动任务 (Auto Task)**：为每个任务配置要执行的脚本（PowerShell / Batch / Node.js），按调度自动执行并记录结果。

- **版本**: 1.1.0 (MVC 重构中)
- **应用名称**: TaskReminder
- **包名**: `com.taskreminder.app`
- **目标平台**: Windows 10+ (x64, NSIS 安装程序)
- **语言**: TypeScript + React

## 近期变更日志

| 日期 | 变更内容 |
|------|----------|
| 2026-06-17 | **UI 现代化改造**: 1. 主题配色更新为现代 Indigo/Pink 渐变风格 (`#6366f1`/`#ec4899`)<br>2. 日志查看移至菜单栏图标弹窗，主界面仅保留手动任务/自动任务两个标签页<br>3. 任务卡片采用扁平化设计，悬停显示操作按钮<br>4. 自动任务卡片脚本预览采用等宽字体代码块<br>**生产路径修复**: 修复 `main.ts` 中 `loadFile` 路径从 `../dist/index.html` 改为 `../../dist/index.html`，解决打包后 `app.asar` 内资源加载失败问题<br>**数据持久化**: 1. `MemoryStore` 替换为基于 `electron-store` 的 `PersistedStore`，tasks/autoTasks/logs 全部持久化到磁盘<br>2. 日志操作 (`addLog`/`getLogs`/`truncateLogs`) 通过 IPC 与主进程通信<br>3. 应用重启后所有数据（任务、自动任务、日志）完整保留 |
| 2026-06-16 | 1. 手动任务列表和自动任务列表均添加序号显示 (`index + 1.`)<br>2. 手动任务 UI 文案统一为"事项"（任务→事项）<br>3. 日志查看模块移除 `log_view` 操作记录<br>4. 日志截断按钮从 LogViewer 内部移至顶部工具栏<br>5. 顶部工具栏三个操作按钮（刷新、截断日志、添加）合并为 `ButtonGroup` + 下拉菜单的动态按钮组，主按钮文字/图标随当前标签页动态变化 |

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Electron 28.x + React 18.x |
| UI | Material-UI (MUI) 5.x |
| 构建 | Vite 5.x + electron-builder 26.x |
| 存储 | electron-store (本地 JSON) / MemoryStore (进程内) |
| 打包 | NSIS 安装包，输出至 `release/` 目录 |
| 语言特性 | TypeScript 严格模式、装饰器 (`experimentalDecorators` / `emitDecoratorMetadata`) |

## 目录结构

```
d:\workspace\java\AiTest\
├── src/
│   ├── electron/              # Electron 主进程
│   │   ├── main.ts            # 主窗口、托盘、IPC、定时调度逻辑
│   │   ├── preload.ts         # contextBridge 暴露 API 给渲染进程
│   │   ├── memoryStore.ts     # 进程内内存存储 (tasks / autoTasks)
│   │   └── scriptExecutor.ts  # 自动任务脚本执行器 (PowerShell/Batch/Node)
│   ├── model/                 # 数据模型层 (MVC)
│   │   ├── taskModel.ts       # TaskStoreModel + TaskModel 接口
│   │   ├── autoTaskModel.ts   # AutoTaskStoreModel + AutoTaskModel 接口
│   │   └── reminderModel.ts   # ReminderModel 提醒调度逻辑
│   ├── types/                 # MUI 主题等类型扩展
│   │   └── mui.d.ts
│   ├── types.ts               # Task / AutoTask / Priority / ReminderFrequency / TaskType 类型
│   ├── preload.ts             # 渲染进程侧 preload 声明 (与 electron/preload.ts 并存)
│   ├── App.tsx                # 主组件 (Tabs：手动任务 / 自动任务)
│   ├── TaskList.tsx           # 手动任务列表组件 (卡片式)
│   ├── TaskForm.tsx           # 手动任务表单 (添加/编辑)
│   ├── AutoTaskList.tsx       # 自动任务列表组件
│   ├── AutoTaskForm.tsx       # 自动任务表单 (添加/编辑)
│   ├── main-renderer.tsx      # React 入口 (主题配置)
│   ├── index.css              # 全局样式
│   └── vite-env.d.ts
├── public/                    # 静态资源 (图标等)
├── dist/                      # Vite 构建输出 (渲染进程)
├── dist-electron/             # TypeScript 编译输出 (主进程)
├── release/                   # electron-builder 打包输出
├── index.html                 # HTML 入口
├── vite.config.ts             # Vite 配置 (React 插件)
├── tsconfig.json              # 渲染进程 TS 配置
├── tsconfig.electron.json     # 主进程 TS 配置 (extends tsconfig.json)
├── SPEC.md                    # 产品需求规范
└── package.json
```

## 构建与运行

### 开发模式

```bash
npm run dev           # 同时启动 Vite + Electron (concurrently)
npm run dev:vite      # 仅启动 Vite 开发服务器 (:5174, strictPort)
npm run dev:electron  # 仅启动 Electron (NODE_ENV=development)
```

> Vite 开发服务器固定端口 **5174** (`strictPort: true`)，`main.ts` 在 dev 模式下加载 `http://localhost:5174`。

### 构建与打包

```bash
npm run build         # tsc + vite build + electron TS 编译 (build:electron)
npm run dist          # 构建 + electron-builder 默认平台打包
npm run dist:win      # Windows 专用打包 (使用 npmmirror 镜像)
```

### 关键路径

- **主进程入口**: `dist-electron/electron/main.js` (package.json `main` 字段)
- **预加载脚本**: `dist-electron/electron/preload.js`
- **渲染构建输出**: `dist/`
- **安装包输出**: `release/`

## 核心功能

### 1. 手动任务管理
- **添加/编辑/删除** 任务，数据持久化
- 任务属性：标题、描述、优先级 (低/中/高)、提醒频率 (每天/每周/每月)、提醒开始日期、截止日期
- 任务状态筛选：全部 / 进行中 / 已完成 / 已过期
- 勾选复选框标记完成/未完成

### 2. 自动任务管理
- 配置脚本 (PowerShell / Batch / Node.js)，按调度自动执行
- 属性：执行频率、开始/结束日期、脚本内容、脚本类型、启用开关
- 记录 `lastExecuted` / `nextExecution` 时间戳
- `scriptExecutor.ts` 提供 `PowerShellExecutor` / `BatchExecutor` / `NodeExecutor` 以及聚合的 `AutoTaskExecutionService`

### 3. 定时提醒 / 调度
- `ReminderModel` 负责手动任务提醒判定（基于 `defaultReminderTime` 和 `checkInterval`）
- `main.ts` 中维护 `reminderInterval` 和 `autoTaskInterval` 两个定时器
- 提醒方式：Windows 桌面通知 + 弹出主窗口
- IPC 事件：`reminder-triggered`、`auto-task-triggered`、`log-added`、`logs-cleared`

### 4. 系统集成
- **系统托盘**: 最小化到托盘，右键菜单 (显示窗口 / 退出)，点击图标切换显示
- **窗口行为**: 关闭按钮 (X) 最小化到托盘，不退出应用；通过托盘菜单"退出"才真正退出
- **日志系统**: AppLog (info/warning/error/success × task/autoTask/system/reminder)

## 数据模型 (`src/types.ts`)

```typescript
interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  reminderFrequency: 'daily' | 'weekly' | 'monthly';
  reminderStartDate: string;  // ISO 日期
  dueDate: string | null;     // ISO 日期, 可选
  completed: boolean;
  createdAt: string;
  type?: 'manual' | 'auto';
}

interface AutoTask {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  executionFrequency: 'daily' | 'weekly' | 'monthly';
  startDate: string;
  endDate: string | null;
  script: string;
  scriptType: 'powershell' | 'batch' | 'node';
  enabled: boolean;
  lastExecuted: string | null;
  nextExecution: string | null;
  createdAt: string;
}
```

> 注：`src/preload.ts` 中的 `AutoTask` 接口使用另一套字段（`frequency`、`executeAt`、`cronExpression`、`actionType`、`command` 等），与 `src/types.ts` 不一致，是已知遗留问题。

## IPC 通信

渲染进程通过 `window.electronAPI` 与主进程通信：

```typescript
window.electronAPI = {
  // 手动任务
  getTasks, saveTasks, onReminderTriggered, removeReminderListener,
  // 自动任务
  getAutoTasks, saveAutoTasks, toggleAutoTask,
  onAutoTaskTriggered, removeAutoTaskListener,
  // 日志
  getLogs, clearLogs, clearLogsByCategory, searchLogs,
  onLogAdded, onLogsCleared, removeLogListeners,
}
```

主要 IPC 频道：`get-tasks`, `save-tasks`, `get-auto-tasks`, `save-auto-tasks`, `toggle-auto-task`, `get-logs`, `clear-logs`, `clear-logs-by-category`, `search-logs`, `reminder-triggered`, `auto-task-triggered`, `log-added`, `logs-cleared`。

## 视觉设计

- **主色**: `#1976D2` (蓝色), **背景**: `#F5F5F5` (浅灰)
- **状态色**: 过期 `#FF5722`, 完成 `#4CAF50`, 警告 `#FFC107`
- **字体**: Microsoft YaHei UI, 主字体 14px
- **窗口**: 900x650 (主进程设定), 最小 700x450
- **卡片式布局**, 8px 圆角, 状态用左侧边框颜色区分
- **MUI 主题扩展**: 见 `src/types/mui.d.ts`

## 架构要点

### MVC 分层
- **Model** (`src/model/`): `TaskStoreModel`、`AutoTaskStoreModel`、`ReminderModel` 封装数据访问和业务逻辑
- **View** (`src/*.tsx`): React + MUI 组件
- **Controller**: `src/electron/main.ts` 承担 IPC 调度和定时器控制

### Electron 安全配置
- `nodeIntegration: false` — 禁用渲染进程 Node 集成
- `contextIsolation: true` — 启用上下文隔离
- 通过 `preload.ts` + `contextBridge` 安全暴露 API

### 退出逻辑
- `isAppQuitting` 布尔变量跟踪退出状态
- `mainWindow.on('close')` 中检查：若非退出操作则 `preventDefault()` 并隐藏窗口
- `app.on('before-quit')` 设置 `isAppQuitting = true` 并清理定时器

## TS 配置说明

- **渲染进程** (`tsconfig.json`): `module: NodeNext`, `noEmit: true` (Vite 处理编译), 严格模式, 启用装饰器
- **主进程** (`tsconfig.electron.json`): extends 基础配置, `outDir: ./dist-electron`, `target: ES2022`, `types: ["node"]`
- 两者都启用 `strict`, `skipLibCheck`, `esModuleInterop`

## 已知问题 / 待改进

1. **类型定义重复/不一致**:
   - `src/types.ts`、`src/model/taskModel.ts` 都定义了 `Task` 接口（字段略有不同）
   - `src/preload.ts` 中的 `AutoTask` 接口使用另一套字段体系（cron / actionType 等），与 `src/types.ts` 不一致
   - `src/preload.ts` 与 `src/electron/preload.ts` 两个 preload 文件并存
2. ~~**存储层切换中**: 主进程 `main.ts` 当前使用 `MemoryStore` (进程内)，而 `model/*Model.ts` 使用 `localStorage`，原计划使用的 `electron-store` 尚未完全接入~~ → **已解决**: 现已全面使用 `electron-store` (`PersistedStore`)，所有数据持久化到磁盘
3. **提醒逻辑**: `ReminderModel` 基于 `defaultReminderTime` (默认 09:00) + `checkInterval` (默认 60s) 窗口判定，并非按每个任务的精确日历调度
4. **托盘图标**: 需要 `public/tray-icon.png`，缺失时回退到生成的默认图标

## 注意事项

- **网络环境**: 在中国大陆构建时，`dist:win` 脚本已配置 npm 镜像和 electron-builder 二进制镜像 (npmmirror)
- **Git 分支**: 当前分支 `reminder-v1.1`，最近提交 "Merge action buttons into dynamic ButtonGroup with dropdown menu"
- **SSH Key**: GitHub 推送使用 ed25519 密钥 (`~/.ssh/id_ed25519`)
