# TaskReminder (任务提醒器) — Project Context

## 项目概述

**TaskReminder** 是一款基于 Electron + React 的 Windows 桌面任务检查表提醒应用。它为每个任务单独设置提醒开始日期、截止日期和提醒频率，按照设定的频率定期提醒用户检查任务。

- **版本**: 1.1.0
- **应用名称**: TaskReminder
- **包名**: `com.taskreminder.app`
- **目标平台**: Windows 10+ (x64, NSIS 安装程序)
- **语言**: TypeScript + React

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Electron 28.x + React 18.x |
| UI | Material-UI (MUI) 5.x |
| 构建 | Vite 5.x + electron-builder 26.x |
| 存储 | electron-store (本地 JSON) |
| 打包 | NSIS 安装包，输出至 `release/` 目录 |

## 目录结构

```
d:\workspace\java\AiTest\
├── src/
│   ├── electron/              # Electron 主进程
│   │   ├── main.ts            # 主窗口、托盘、IPC、定时提醒逻辑
│   │   └── preload.ts         # contextBridge 暴露 API 给渲染进程
│   ├── types/                 # 类型定义
│   ├── App.tsx                # 主组件 (任务管理 UI 入口)
│   ├── TaskList.tsx           # 任务列表组件 (卡片式展示)
│   ├── TaskForm.tsx           # 任务表单组件 (添加/编辑)
│   ├── main-renderer.tsx      # React 入口 (主题配置)
│   ├── index.css              # 全局样式
│   └── types.ts               # Task、Priority、ReminderFrequency 类型
├── public/                    # 静态资源 (图标等)
├── dist/                      # Vite 构建输出 (渲染进程)
├── dist-electron/             # TypeScript 编译输出 (主进程)
├── release/                   # electron-builder 打包输出
├── index.html                 # HTML 入口
├── vite.config.ts             # Vite 配置 (React 插件)
├── tsconfig.json              # 渲染进程 TS 配置
├── tsconfig.electron.json     # 主进程 TS 配置 (extends tsconfig.json)
└── package.json
```

## 构建与运行

### 开发模式

```bash
npm run dev           # 同时启动 Vite + Electron (concurrently)
npm run dev:vite      # 仅启动 Vite 开发服务器 (:5173)
npm run dev:electron  # 仅启动 Electron (NODE_ENV=development)
```

### 构建与打包

```bash
npm run build         # tsc + vite build + electron TS 编译
npm run dist          # 构建 + electron-builder 默认平台打包
npm run dist:win      # Windows 专用打包 (使用国内镜像)
```

### 关键路径

- **主进程入口**: `dist-electron/main.js` (package.json `main` 字段)
- **预加载脚本**: `dist-electron/preload.js`
- **渲染构建输出**: `dist/`
- **安装包输出**: `release/`

## 核心功能

### 1. 任务管理
- **添加/编辑/删除** 任务，数据持久化到 `electron-store`
- 任务属性：标题、描述、优先级 (低/中/高)、提醒频率 (每天/每周/每月)、提醒开始日期、截止日期
- 任务状态筛选：全部 / 进行中 / 已完成 / 已过期
- 勾选复选框标记完成/未完成

### 2. 定时提醒
- 固定 2 小时间隔触发系统通知 (当前实现为固定间隔，非智能日历调度)
- 提醒方式：Windows 桌面通知 + 弹出主窗口
- 使用 IPC `reminder-triggered` 事件通知渲染进程

### 3. 系统集成
- **系统托盘**: 最小化到托盘，右键菜单 (显示窗口 / 退出)，点击图标切换显示
- **窗口行为**: 关闭按钮 (X) 最小化到托盘，不退出应用；通过托盘菜单"退出"才真正退出
- **数据持久化**: `electron-store` 存储在用户数据目录，JSON 格式

## 视觉设计

- **主色**: `#1976D2` (蓝色), **背景**: `#F5F5F5` (浅灰)
- **状态色**: 过期 `#FF5722` (橙红), 完成 `#4CAF50` (绿色), 警告 `#FFC107` (黄色)
- **字体**: Microsoft YaHei UI, 主字体 14px
- **窗口**: 800x600 (主进程设定), 最小 600x400
- **卡片式布局**, 8px 圆角, 状态用左侧边框颜色区分

## 架构要点

### IPC 通信
渲染进程通过 `window.electronAPI` 与主进程通信：

```typescript
window.electronAPI = {
  getTasks(): Promise<Task[]>,
  saveTasks(tasks: Task[]): Promise<boolean>,
  getTimeUntilReminder(): Promise<number>,
  onReminderTriggered(callback),
  removeReminderListener()
}
```

IPC 频道：`get-tasks`, `save-tasks`, `get-time-until-reminder`, `reminder-triggered`

### 数据模型 (`types.ts`)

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
}
```

### Electron 安全配置
- `nodeIntegration: false` — 禁用渲染进程 Node 集成
- `contextIsolation: true` — 启用上下文隔离
- 通过 `preload.ts` + `contextBridge` 安全暴露 API

### 退出逻辑
- `isAppQuitting` 布尔变量跟踪退出状态
- `mainWindow.on('close')` 中检查：若非退出操作则 `preventDefault()` 并隐藏窗口
- `app.on('before-quit')` 设置 `isAppQuitting = true` 并清理定时器

## TS 配置说明

- **渲染进程** (`tsconfig.json`): `module: NodeNext`, `noEmit: true` (Vite 处理编译), 严格模式
- **主进程** (`tsconfig.electron.json`): extends 基础配置, `outDir: ./dist-electron`, `target: ES2022`
- 两者都启用 `strict`, `skipLibCheck`, `esModuleInterop`

## 已知限制 / 待改进

1. **提醒逻辑**: 当前为固定 2 小时间隔，未实现基于每个任务设定的智能日历调度
2. **任务类型不一致**: 主进程 `main.ts` 中的 Task 接口缺少 `reminderFrequency` 和 `reminderStartDate` 字段，仅保存基础字段
3. **倒计时显示**: SPEC 要求"界面上不显示倒计时"，当前代码中 `timeUntilReminder` 变量存在但未暴露到 UI
4. **托盘图标**: 需要 `public/tray-icon.png`，缺失时回退到生成的蓝色方块

## 注意事项

- **网络环境**: 在中国大陆构建时，`dist:win` 脚本已配置 npm 镜像和 electron-builder 二进制镜像
- **Git 分支**: 当前分支 `reminder-v1.1`，最近提交清理了旧版本代码
- **SSH Key**: GitHub 推送使用 ed25519 密钥 (`~/.ssh/id_ed25519`)
