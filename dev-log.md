# 开发日志

## 2026-06-11 修复 `npm run dev` 浏览器无响应问题

### 现象
- `npm run build` 成功，但 `npm run dev` 时浏览器长时间无响应

### 根因分析

**问题1：CSP 策略阻止 Vite 开发服务器运行**
- `index.html` 中的 Content-Security-Policy 缺少 `connect-src` 指令，Vite HMR 的 WebSocket 连接被阻止
- `script-src` 缺少 `'unsafe-eval'`，Vite 模块转换所需的 eval() 被阻止
- 生产构建不受影响（所有资源同源加载，无需 HMR 和 eval）

**问题2：`build:electron` 脚本与 `main` 字段路径不匹配**
- `package.json` 的 `main` 字段指向 `dist-electron/electron/main.js`
- 但 `build:electron` 脚本输出到 `dist-electron/`（缺少 `electron/` 子目录）
- 新增的 `memoryStore.ts`、`scriptExecutor.ts` 未被编译
- `tsconfig.electron.json` 继承了 `noEmit: true`，导致 tsc 不输出文件

### 修复内容

| 文件 | 修改 |
|------|------|
| `index.html` | CSP 添加 `connect-src 'self' ws://localhost:5174`、`script-src 'unsafe-eval'` |
| `package.json` | `build:electron` 改为 `npx tsc -p tsconfig.electron.json` |
| `tsconfig.electron.json` | 添加 `noEmit: false`、`allowImportingTsExtensions: false`，include 添加 `src/types.ts` |

### 验证结果
- `npm run build` 成功
- `npm run dev` 成功启动 Vite 开发服务器和 Electron 窗口
