# 任务检查表提醒应用规范

## 1. 项目概述

- **项目名称**: TaskReminder (任务提醒器)
- **项目类型**: Windows 桌面应用程序
- **核心功能**: 为每个任务单独设置提醒开始日期、截止日期和提醒频率，按照设定的频率定期提醒用户
- **目标用户**: 需要日常任务管理的 Windows 10 用户

## 2. 技术栈

- **框架**: Electron 28.x + React 18.x
- **UI**: Material-UI (MUI) 5.x (现代化 Indigo/Pink 主题)
- **构建工具**: Vite 5.x + electron-builder 26.x
- **数据存储**: electron-store (本地 JSON 文件，自动持久化)
- **安全策略**: Content-Security-Policy (CSP) 配置，支持开发模式 HMR

## 3. UI/UX 规范

### 3.1 窗口设计

- **主窗口**: 900x650 像素，可调整大小，最小 700x450
- **窗口行为**:
  - 正常关闭时最小化到系统托盘
  - 从托盘恢复时显示主窗口
  - 关闭按钮 (X) 最小化到托盘，不退出应用
  - 退出应用需要通过托盘菜单选择"退出"

### 3.2 视觉设计

- **配色方案**:
  - 主色: #6366f1 (Indigo 靛蓝，现代风格)
  - 次色: #ec4899 (Pink 粉红，强调色)
  - 背景色: #f8fafc (极浅灰蓝背景)
  - 强调色: #FF5722 (橙红，用于过期任务)
  - 成功色: #4CAF50 (绿色，用于完成任务)
  - 警告色: #FFC107 (黄色，用于即将到期任务)
  - 卡片背景: #FFFFFF (纯白)
  - 渐变效果: 主按钮、AppBar 采用 Indigo→Pink 线性渐变

- **字体**:
  - 主字体: Microsoft YaHei UI, 14px
  - 标题: 26px, 加粗
  - 副标题: 18px, 中等
  - 代码字体: Consolas, Monaco, monospace (自动任务脚本预览)

- **间距**: 8px 基础单位
- **圆角**: 8px (卡片、按钮)
- **阴影**: 适度使用阴影增加层次感 (modern subtle shadows)
- **动画**: 
  - 卡片悬停提升效果 (`translateY(-2px)`)
  - 按钮悬停渐变变化
  - 平滑过渡 (`transition: all 0.2s ease`)

### 3.3 组件设计

#### 任务卡片
- 采用扁平化卡片式布局，替代传统列表
- 每行任务包含：序号、复选框、任务标题、优先级标签、提醒频率、开始日期、截止日期、操作按钮
- 任务状态用左侧边框颜色区分：
  - 未完成: 默认灰色边框
  - 进行中: 蓝色边框
  - 已完成: 绿色 + 删除线
  - 已过期: 红色 + 警告图标
- 悬停效果：卡片微微提升 (`translateY(-2px)`)，操作按钮从透明渐显
- 扁平化设计：去除冗余装饰，聚焦内容层次

#### 任务表单
- 标题输入框 (必填)
- 描述文本域 (可选)
- 优先级选择: 低/中/高
- 提醒开始日期选择器 (必填)
- 截止日期选择器 (可选)
- 提醒频率选择: 每天/每周/每月

#### 顶部工具栏
- 动态操作按钮组 (`ButtonGroup` + 下拉菜单)，主按钮文字/图标随当前标签页动态变化：
  - 提醒事项页：主按钮为"添加提醒事项"
  - 自动任务页：主按钮为"添加自动任务"
- 下拉菜单包含所有操作（刷新、添加提醒事项、添加自动任务）
- 应用标题和图标
- 日志查看图标：点击弹出日志查看对话框（独立于主标签页）

#### 日志查看对话框
- 日志查看从主标签页移至 AppBar 图标弹出的对话框
- 日志列表支持按类型筛选和关键词搜索
- 日志类型筛选下拉框不显示"日志查看"选项
- 日志截断功能在对话框内触发，弹窗中配置保留数量
- 日志查看操作不再记录到日志系统中
- 主界面仅保留两个标签页：提醒事项、自动任务

#### 自动任务卡片
- 采用与手动任务一致的扁平化卡片设计
- 脚本预览区域采用等宽字体代码块展示 (`font-family: Consolas, Monaco, monospace`)
- 代码块带浅灰背景和圆角，便于区分普通文本
- 悬停显示操作按钮（执行、编辑、删除）

#### 托盘图标
- 任务图标
- 右键菜单: 显示窗口、退出

## 4. 功能规范

### 4.1 任务管理功能

- **添加任务**: 输入标题、描述、优先级、提醒开始日期、截止日期、提醒频率
- **编辑任务**: 点击任务行进入编辑模式
- **删除任务**: 点击删除按钮确认后删除
- **更新进度**: 勾选复选框标记完成/未完成
- **任务分类**: 按状态筛选 (全部/进行中/已完成/已过期)
- **任务序号**: 手动任务列表和自动任务列表均显示序号（从 1 开始）

### 4.2 定时提醒机制

- **提醒频率**: 每个任务可单独设置
  - 每天：每天在同一时间提醒
  - 每周：每周的同一天在同一时间提醒
  - 每月：每月的同一天在同一时间提醒
- **提醒开始日期**: 从此日期开始生效
- **截止日期**: 超过此日期不再提醒（可选，不设置则永久提醒）
- **提醒方式**:
  1. 桌面通知 (Windows 系统通知)
  2. 弹出主窗口显示任务列表
- **提醒内容**: "该检查您的任务了！" + 任务标题
- **不再显示计时器**: 界面上不显示倒计时

### 4.3 数据持久化

- **存储方案**: electron-store (自动持久化到用户数据目录)
- **数据格式**: JSON
- **保存内容**: 
  - 手动任务列表 (tasks)
  - 自动任务列表 (autoTasks)
  - 操作日志 (logs)
- **持久化机制**: 
  - 所有数据变更自动同步到磁盘，无需手动保存
  - 应用重启后完整恢复所有任务、自动任务和日志数据
  - 日志支持截断以控制存储大小

### 4.4 系统集成

- **系统托盘**:
  - 最小化时显示托盘图标
  - 托盘右键菜单: 显示窗口、退出
  - 托盘点击: 显示/隐藏主窗口
- **通知**: 使用 Windows 原生通知

## 7. IPC 通信规范

渲染进程通过 `window.electronAPI` 与主进程通信：

### 7.1 任务相关

```typescript
window.electronAPI = {
  // 手动任务
  getTasks: () => Promise<Task[]>,
  saveTasks: (tasks: Task[]) => Promise<void>,
  onReminderTriggered: (callback) => void,
  removeReminderListener: (callback) => void,
  
  // 自动任务
  getAutoTasks: () => Promise<AutoTask[]>,
  saveAutoTasks: (autoTasks: AutoTask[]) => Promise<void>,
  toggleAutoTask: (id: string) => Promise<void>,
  onAutoTaskTriggered: (callback) => void,
  removeAutoTaskListener: (callback) => void,
}
```

### 7.2 日志相关 (通过主进程持久化)

```typescript
window.electronAPI = {
  // 日志操作
  getLogs: () => Promise<LogEntry[]>,
  truncateLogs: (keepCount: number) => Promise<{ removedCount: number; keptCount: number }>,
  getLogCounts: () => Promise<{ total: number; system: number }>,
  addLog: (type: string, message: string, taskId?: string, taskTitle?: string, isSystemLog?: boolean) => Promise<LogEntry>,
  
  // 日志事件监听
  onLogAdded: (callback) => void,
  onLogsCleared: (callback) => void,
  removeLogListeners: (callback) => void,
}
```

主要 IPC 频道：`get-tasks`, `save-tasks`, `get-auto-tasks`, `save-auto-tasks`, `toggle-auto-task`, `get-logs`, `truncate-logs`, `get-log-counts`, `add-log`, `reminder-triggered`, `auto-task-triggered`, `log-added`, `logs-cleared`。

## 8. 验收标准

1. 应用能成功构建为 .exe 文件
2. 应用启动后显示主窗口
3. 可以添加、编辑、删除任务
4. 任务数据在重启后保留（手动任务、自动任务、日志）
5. 每个任务按照设定的频率（每天/每周/每月）提醒
6. 提醒从设定的开始日期生效，到截止日期结束
7. 应用可以最小化到系统托盘
8. 关闭主窗口不退出应用 (最小化到托盘)
9. 可以从托盘菜单退出应用
10. 界面上不显示计时器
11. 打包后的安装程序能正常加载资源（无 CSP 或路径错误）
12. 开发模式支持 HMR 热更新

## 9. 构建与部署规范

### 9.1 开发环境配置

- **Vite 开发服务器**: 固定端口 5174 (`strictPort: true`)
- **CSP 策略** (index.html):
  - `connect-src 'self' ws://localhost:5174` (允许 Vite HMR WebSocket)
  - `script-src 'self' 'unsafe-eval'` (允许 Vite 模块转换)
  - 生产构建不受影响（所有资源同源加载）

### 9.2 生产打包路径

- **主进程入口**: `dist-electron/electron/main.js`
- **渲染进程构建输出**: `dist/index.html`
- **loadFile 路径**: `path.join(__dirname, '../../dist/index.html')`
  - 原因：打包后 `__dirname` 指向 `app.asar/dist-electron/electron/`
  - 需要回退两级目录才能到达 `dist/`
- **托盘图标路径**: 使用 `process.resourcesPath` 访问打包资源

### 9.3 TypeScript 配置

- **渲染进程** (`tsconfig.json`): `module: NodeNext`, `noEmit: true`, 严格模式
- **主进程** (`tsconfig.electron.json`): `outDir: ./dist-electron`, `target: ES2022`, `noEmit: false`
- 两者都启用 `strict`, `skipLibCheck`, `esModuleInterop`, `experimentalDecorators`

### 9.4 构建命令

```bash
npm run dev           # 开发模式 (Vite + Electron)
npm run build         # 生产构建 (tsc + vite build + electron 编译)
npm run dist:win      # Windows NSIS 安装包 (使用 npmmirror 镜像)
```

### 9.5 已知问题与解决方案

| 问题 | 原因 | 解决方案 |
|------|------|----------|
| 开发模式浏览器无响应 | CSP 缺少 `connect-src` 和 `unsafe-eval` | index.html 添加对应 CSP 指令 |
| `build:electron` 输出路径错误 | tsc 缺少 `electron/` 子目录 | 使用 `npx tsc -p tsconfig.electron.json` |
| 生产打包后白屏 | `loadFile` 路径不正确 | 使用 `../../dist/index.html` 而非 `../dist/index.html` |
| `memoryStore.ts` 未编译 | `tsconfig.electron.json` 继承 `noEmit: true` | 显式设置 `noEmit: false` |
