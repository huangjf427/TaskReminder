import { app, BrowserWindow, Tray, Menu, ipcMain, Notification, nativeImage, NativeImage } from 'electron';
import * as path from 'path';
import Store from 'electron-store';

interface Task {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  dueDate: string | null;
  completed: boolean;
  createdAt: string;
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
let reminderInterval: NodeJS.Timeout | null = null;
let timeUntilReminder = 2 * 60 * 60 * 1000; // 2小时（毫秒）
const REMINDER_INTERVAL = 2 * 60 * 60 * 1000; // 2小时

const isDev = process.env.NODE_ENV === 'development';

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    minWidth: 600,
    minHeight: 400,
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
  // 创建一个简单的托盘图标（16x16 的数据URL）
  const iconPath = isDev
    ? path.join(__dirname, '../public/tray-icon.png')
    : path.join(__dirname, '../dist/tray-icon.png');

  // 如果图标不存在，创建一个默认图标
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
  tray.setToolTip('Task Reminder');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Window',
      click: () => {
        mainWindow?.show();
        mainWindow?.focus();
      }
    },
    { type: 'separator' },
    {
      label: 'Exit',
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

function showReminder(): void {
  // 显示 Windows 系统通知
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: 'Task Reminder',
      body: 'Time to check your tasks!',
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
  mainWindow?.webContents.send('reminder-triggered');

  // 重置提醒计时器
  timeUntilReminder = REMINDER_INTERVAL;
}

function startReminder(): void {
  // 每秒更新倒计时
  reminderInterval = setInterval(() => {
    timeUntilReminder = Math.max(0, timeUntilReminder - 1000);

    // 到达提醒时间
    if (timeUntilReminder <= 0) {
      showReminder();
    }
  }, 1000);
}

// IPC 处理程序
ipcMain.handle('get-tasks', () => {
  return store.get('tasks', []);
});

ipcMain.handle('save-tasks', (_event, tasks: Task[]) => {
  store.set('tasks', tasks);
  return true;
});

ipcMain.handle('get-time-until-reminder', () => {
  return timeUntilReminder;
});

app.whenReady().then(() => {
  createWindow();
  createTray();
  startReminder();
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
  if (reminderInterval) {
    clearInterval(reminderInterval);
  }
});
