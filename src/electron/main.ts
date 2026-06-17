import { app, BrowserWindow, Tray, Menu, ipcMain, Notification, nativeImage, NativeImage } from 'electron';
import * as path from 'path';
import { Task, AutoTask } from '../types';
import { AutoTaskExecutionService } from './scriptExecutor';
import { PersistedStore } from './memoryStore';
import { addLog, initLogs, setStoreProvider, getLogs, truncateLogs, getLogCount, getSystemLogCount } from '../model/logModel';

const store = new PersistedStore();

// Initialize the store provider for log persistence
setStoreProvider(() => store);
initLogs();

const executionService = new AutoTaskExecutionService();

let isAppQuitting = false;
let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let reminderInterval: NodeJS.Timeout | null = null;
let autoTaskInterval: NodeJS.Timeout | null = null;

const isDev = process.env.NODE_ENV === 'development';

app.disableHardwareAcceleration();

app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-gpu-compositing');

if (isDev) {
  app.commandLine.appendSwitch('no-sandbox');
  app.commandLine.appendSwitch('disable-setuid-sandbox');
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 650,
    minWidth: 700,
    minHeight: 450,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    show: false,
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5174');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  mainWindow.on('close', (event) => {
    if (!isAppQuitting) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray(): void {
  const iconPath = isDev
    ? path.join(__dirname, '../public/tray-icon.png')
    : path.join(process.resourcesPath, 'app.asar.unpacked/dist/tray-icon.png');

  let trayIcon: NativeImage;
  try {
    trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) {
      trayIcon = createDefaultIcon();
    }
  } catch {
    trayIcon = createDefaultIcon();
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('MyReminder');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示窗口',
      click: () => {
        mainWindow?.show();
        mainWindow?.focus();
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        isAppQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    if (mainWindow?.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow?.show();
      mainWindow?.focus();
    }
  });
}

function createDefaultIcon(): NativeImage {
  const size = 16;
  const canvas = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    canvas[i * 4] = 25;
    canvas[i * 4 + 1] = 118;
    canvas[i * 4 + 2] = 210;
    canvas[i * 4 + 3] = 255;
  }
  return nativeImage.createFromBuffer(canvas, { width: size, height: size });
}

function showReminder(task: Task): void {
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: '任务提醒',
      body: `该检查您的任务了！\n${task.title}`,
      silent: false,
    });
    notification.show();
  }

  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  }

  mainWindow?.webContents.send('reminder-triggered', task);
}

function shouldTriggerReminder(task: Task, now: Date): boolean {
  if (task.completed) return false;

  const startDate = new Date(task.reminderStartDate);
  if (startDate > now) return false;

  if (task.dueDate) {
    const dueDate = new Date(task.dueDate);
    if (dueDate < now) return false;
  }

  const [hours, minutes] = '09:00'.split(':').map(Number);
  const reminderTime = new Date(now);
  reminderTime.setHours(hours, minutes, 0, 0);

  const timeDiff = Math.abs(now.getTime() - reminderTime.getTime());
  const withinWindow = timeDiff < 60000;

  if (!withinWindow) return false;

  return isReminderDay(task, now);
}

function isReminderDay(task: Task, now: Date): boolean {
  const startDate = new Date(task.reminderStartDate);

  switch (task.reminderFrequency) {
    case 'daily':
      return now >= startDate;

    case 'weekly':
      const daysBetween = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      return daysBetween >= 0 && daysBetween % 7 === 0;

    case 'monthly':
      if (now.getFullYear() < startDate.getFullYear()) return false;
      
      const targetDay = startDate.getDate();
      const currentDay = now.getDate();
      
      if (now.getFullYear() === startDate.getFullYear()) {
        if (now.getMonth() < startDate.getMonth()) return false;
        if (now.getMonth() === startDate.getMonth()) {
          return currentDay >= targetDay;
        }
      }
      
      const monthsElapsed = (now.getFullYear() - startDate.getFullYear()) * 12 + 
                           (now.getMonth() - startDate.getMonth());
      
      if (monthsElapsed === 0) {
        return currentDay >= targetDay;
      }
      
      return currentDay >= targetDay;

    default:
      return false;
  }
}

function startReminder(): void {
  reminderInterval = setInterval(() => {
    const now = new Date();
    const tasks = store.get('tasks', []);
    
    for (const task of tasks) {
      if (shouldTriggerReminder(task, now)) {
        showReminder(task);
      }
    }
  }, 60000);
}

async function executeAutoTask(autoTask: AutoTask): Promise<void> {
  console.log(`执行自动任务: ${autoTask.title}`);
  
  addLog('auto_task_start', `自动任务开始执行: ${autoTask.title}`, autoTask.id, autoTask.title);
  
  try {
    const result = await executionService.executeAutoTask(
      autoTask.id,
      autoTask.script,
      autoTask.scriptType
    );

    if (result.success) {
      console.log(`自动任务执行成功: ${autoTask.title}`);
      addLog('auto_task_end', `自动任务执行成功: ${autoTask.title}`, autoTask.id, autoTask.title);
      
      if (result.output && result.output.trim()) {
        const output = result.output.substring(0, 500);
        addLog('auto_task_output', `自动任务输出: ${output}${result.output.length > 500 ? '...' : ''}`, autoTask.id, autoTask.title);
      }
      
      // 发送通知
      if (Notification.isSupported()) {
        const notification = new Notification({
          title: '自动任务执行成功',
          body: `${autoTask.title}\n执行时间: ${result.executionTime}ms`,
          silent: false,
        });
        notification.show();
      }
    } else {
      console.error(`自动任务执行失败: ${autoTask.title}`, result.error);
      addLog('auto_task_end', `自动任务执行失败: ${autoTask.title}, 错误: ${result.error}`, autoTask.id, autoTask.title);
      
      // 发送错误通知
      if (Notification.isSupported()) {
        const notification = new Notification({
          title: '自动任务执行失败',
          body: `${autoTask.title}\n错误: ${result.error}`,
          silent: false,
        });
        notification.show();
      }
    }

    // 更新执行时间
    const autoTasks = store.get('autoTasks', []);
    const taskIndex = autoTasks.findIndex(t => t.id === autoTask.id);
    if (taskIndex !== -1) {
      autoTasks[taskIndex].lastExecuted = new Date().toISOString();
      autoTasks[taskIndex].nextExecution = calculateNextExecution(autoTasks[taskIndex]);
      store.set('autoTasks', autoTasks);
    }

    // 通知渲染进程
    mainWindow?.webContents.send('auto-task-executed', {
      taskId: autoTask.id,
      result
    });
  } catch (error) {
    console.error(`自动任务执行异常: ${autoTask.title}`, error);
    addLog('auto_task_end', `自动任务执行异常: ${autoTask.title}, 错误: ${String(error)}`, autoTask.id, autoTask.title);
  }
}

function calculateNextExecution(autoTask: AutoTask): string | null {
  if (!autoTask.enabled) return null;

  const now = new Date();
  const startDate = new Date(autoTask.startDate);
  const [hours, minutes] = (autoTask.executionTime || '09:00').split(':').map(Number);

  // Build the first possible execution datetime from startDate + executionTime
  const firstExec = new Date(startDate);
  firstExec.setHours(hours, minutes, 0, 0);

  if (firstExec > now) {
    return firstExec.toISOString();
  }

  if (autoTask.endDate) {
    const endDate = new Date(autoTask.endDate);
    endDate.setHours(23, 59, 59, 999);
    if (endDate < now) return null;
  }

  // Base date for calculating the next occurrence
  const lastExecuted = autoTask.lastExecuted ? new Date(autoTask.lastExecuted) : startDate;
  const nextDate = new Date(lastExecuted);
  nextDate.setHours(hours, minutes, 0, 0);

  // If the computed time today hasn't passed yet relative to lastExecuted context,
  // advance by one period
  if (nextDate <= lastExecuted) {
    switch (autoTask.executionFrequency) {
      case 'daily':
        nextDate.setDate(nextDate.getDate() + 1);
        break;
      case 'weekly':
        nextDate.setDate(nextDate.getDate() + 7);
        break;
      case 'monthly':
        nextDate.setMonth(nextDate.getMonth() + 1);
        break;
    }
  } else {
    // lastExecuted was before today's execution time, so next is today at executionTime
    // (already set above)
  }

  if (autoTask.endDate) {
    const endDate = new Date(autoTask.endDate);
    endDate.setHours(23, 59, 59, 999);
    if (nextDate > endDate) return null;
  }

  return nextDate.toISOString();
}

function startAutoTaskExecution(): void {
  autoTaskInterval = setInterval(async () => {
    const now = new Date();
    const autoTasks = store.get('autoTasks', []);

    for (const autoTask of autoTasks) {
      if (!autoTask.enabled) continue;

      const nextExecStr = autoTask.nextExecution || calculateNextExecution(autoTask);
      if (!nextExecStr) continue;

      const nextExec = new Date(nextExecStr);
      if (nextExec <= now) {
        await executeAutoTask(autoTask);
      }
    }
  }, 60000);
}

// IPC 处理程序
ipcMain.handle('get-tasks', () => {
  return store.get('tasks', []);
});

ipcMain.handle('save-tasks', (_event, tasks: Task[]) => {
  store.set('tasks', tasks);
  return true;
});

ipcMain.handle('get-auto-tasks', () => {
  return store.get('autoTasks', []);
});

ipcMain.handle('save-auto-tasks', (_event, autoTasks: AutoTask[]) => {
  // Ensure nextExecution is computed for tasks that don't have one
  const updated = autoTasks.map(task => ({
    ...task,
    nextExecution: task.nextExecution || calculateNextExecution(task)
  }));
  store.set('autoTasks', updated);
  return true;
});

ipcMain.handle('execute-auto-task', async (_event, autoTask: AutoTask) => {
  await executeAutoTask(autoTask);
  return true;
});

ipcMain.handle('get-auto-task-execution-history', (_event, taskId: string) => {
  return executionService.getExecutionHistory(taskId);
});

// 日志 IPC 处理程序
ipcMain.handle('get-logs', () => {
  return getLogs();
});

ipcMain.handle('truncate-logs', (_event, keepCount: number) => {
  return truncateLogs(keepCount);
});

ipcMain.handle('get-log-counts', () => {
  return { total: getLogCount(), system: getSystemLogCount() };
});

ipcMain.handle('add-log', (_event, type: string, message: string, taskId?: string, taskTitle?: string, isSystemLog?: boolean) => {
  return addLog(type as any, message, taskId, taskTitle, isSystemLog);
});

app.whenReady().then(() => {
  createWindow();
  createTray();
  startReminder();
  startAutoTaskExecution();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  isAppQuitting = true;
  if (reminderInterval) {
    clearInterval(reminderInterval);
  }
  if (autoTaskInterval) {
    clearInterval(autoTaskInterval);
  }
});