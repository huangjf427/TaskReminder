import { app, BrowserWindow, Tray, Menu, ipcMain, Notification, nativeImage, NativeImage } from 'electron';
import * as path from 'path';
import Store from 'electron-store';
import { Task } from '../types';

interface StoreSchema {
  tasks: Task[];
}

const store = new Store<StoreSchema>({
  defaults: {
    tasks: []
  }
});

let isAppQuitting = false;
let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let reminderInterval: NodeJS.Timeout | null = null;

const isDev = process.env.NODE_ENV === 'development';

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
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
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
    : path.join(__dirname, '../dist/tray-icon.png');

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
  startReminder();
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
});