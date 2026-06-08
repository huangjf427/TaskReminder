import { app, BrowserWindow, Tray, Menu, ipcMain, Notification, nativeImage, NativeImage } from 'electron';
import * as path from 'path';
import Store from 'electron-store';

interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  reminderFrequency: 'daily' | 'weekly' | 'monthly';
  reminderStartDate: string;
  dueDate: string | null;
  completed: boolean;
  createdAt: string;
  lastReminderDate?: string; // 记录上次提醒日期，避免重复提醒
}

interface StoreSchema {
  tasks: Task[];
}

const store = new Store<StoreSchema>({
  defaults: {
    tasks: []
  }
});

// 自定义属性用于跟踪应用退出状态
let isAppQuitting = false;

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let reminderCheckInterval: NodeJS.Timeout | null = null;

const isDev = process.env.NODE_ENV === 'development';

function createWindow(): void {
  const iconPath = isDev
    ? path.join(__dirname, '../../public/icon-512x512.png')
    : path.join(__dirname, '../../public/icon-512x512.png');

  mainWindow = new BrowserWindow({
    width: 900,
    height: 650,
    minWidth: 700,
    minHeight: 450,
    icon: iconPath,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    show: false,
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // 关闭按钮最小化到托盘，而不是退出应用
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
  // 图标路径
  const iconPath = isDev
    ? path.join(__dirname, '../../public/icon-16x16.png')
    : path.join(__dirname, '../../public/icon-16x16.png');

  // 加载托盘图标
  let trayIcon: NativeImage;
  try {
    trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) {
      console.warn('托盘图标为空，使用默认图标');
      trayIcon = createDefaultIcon();
    }
  } catch (err) {
    console.warn('加载托盘图标失败:', err);
    trayIcon = createDefaultIcon();
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('任务提醒器');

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

  // 点击托盘图标显示/隐藏窗口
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
  // 创建一个简单的 16x16 蓝色方块图标
  const size = 16;
  const canvas = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    canvas[i * 4] = 25;      // R
    canvas[i * 4 + 1] = 118; // G
    canvas[i * 4 + 2] = 210; // B
    canvas[i * 4 + 3] = 255; // A
  }
  return nativeImage.createFromBuffer(canvas, { width: size, height: size });
}

function showReminder(task: Task): void {
  // 显示 Windows 系统通知
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: '任务提醒',
      body: `该检查您的任务了！\n${task.title}`,
      silent: false,
    });
    notification.show();
  }

  // 弹出主窗口
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  }

  // 通知渲染进程
  mainWindow?.webContents.send('reminder-triggered', task);
}

function checkReminders(): void {
  const tasks = store.get('tasks', []);
  const now = new Date();
  const today = now.toDateString();

  tasks.forEach((task) => {
    // 如果任务已完成，不提醒
    if (task.completed) return;

    // 检查开始日期
    const startDate = new Date(task.reminderStartDate);
    if (now < startDate) return;

    // 检查截止日期
    if (task.dueDate) {
      const dueDate = new Date(task.dueDate);
      if (now > dueDate) return;
    }

    // 检查是否需要提醒（基于频率）
    const lastReminderDate = task.lastReminderDate ? new Date(task.lastReminderDate).toDateString() : null;
    let shouldRemind = false;

    if (lastReminderDate !== today) {
      // 今天还没提醒过
      switch (task.reminderFrequency) {
        case 'daily':
          shouldRemind = true;
          break;
        case 'weekly':
          // 检查是否是同一天（每周的同一周）
          const lastWeek = Math.floor(startDate.getTime() / (7 * 24 * 60 * 60 * 1000));
          const currentWeek = Math.floor(now.getTime() / (7 * 24 * 60 * 60 * 1000));
          shouldRemind = lastWeek !== currentWeek;
          break;
        case 'monthly':
          // 检查是否是同一个月
          const lastMonth = startDate.getMonth() + startDate.getFullYear() * 12;
          const currentMonth = now.getMonth() + now.getFullYear() * 12;
          shouldRemind = lastMonth !== currentMonth;
          break;
      }
    }

    if (shouldRemind) {
      showReminder(task);
      // 更新上次提醒日期
      task.lastReminderDate = now.toISOString();
    }
  });

  // 保存更新后的任务列表
  store.set('tasks', tasks);
}

function startReminderCheck(): void {
  // 每分钟检查一次是否有任务需要提醒
  reminderCheckInterval = setInterval(() => {
    checkReminders();
  }, 60 * 1000); // 每分钟检查一次
}

// IPC 处理程序
ipcMain.handle('get-tasks', () => {
  return store.get('tasks', []);
});

ipcMain.handle('save-tasks', (_event, tasks: Task[]) => {
  store.set('tasks', tasks);
  return true;
});

app.whenReady().then(() => {
  createWindow();
  createTray();
  startReminderCheck();
});

app.on('window-all-closed', () => {
  // 在 macOS 上通常不退出应用
  if (process.platform !== 'darwin') {
    // 不调用 app.quit()，让应用在托盘运行
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  isAppQuitting = true;
  if (reminderCheckInterval) {
    clearInterval(reminderCheckInterval);
  }
});
